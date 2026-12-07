#!/usr/bin/env python3
"""Import diagnostic research into a private, reproducible SQLite catalog."""

import argparse
from collections import Counter
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import sqlite3
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
import zipfile


ROOT = Path(__file__).resolve().parents[1]
CODE = re.compile(r"[PBCU][0-3][0-9A-F]{3}")
RESERVED = re.compile(r"^(?:reserved\b|unused\b|manufacturer[- ]controlled(?: dtc)?$|not assigned\b)", re.I)
LIMIT = 48 * 1024**2
FILES = {
    "obdex.json": "https://foerbsnavi.github.io/OBDex/generic.min.json",
    "obdex-meta.json": "https://foerbsnavi.github.io/OBDex/meta.json",
    "wal33d.sqlite3": "https://raw.githubusercontent.com/Wal33D/dtc-database/main/data/dtc_codes.db",
    "wal33d-license.txt": "https://raw.githubusercontent.com/Wal33D/dtc-database/main/LICENSE",
    "tekseport.json": "https://raw.githubusercontent.com/tekseport/obd2-codes/main/obd2-codes.json",
    "tekseport-license.txt": "https://raw.githubusercontent.com/tekseport/obd2-codes/main/LICENSE",
}
SOURCES = {
    "seed": ("DiagDoc_DTC_Research.zip", "Условия upstream указаны в архиве"),
    "obdex": ("https://github.com/foerbsnavi/OBDex", "CC0-1.0 (данные)"),
    "wal33d": ("https://github.com/Wal33D/dtc-database", "MIT (заявлено, происхождение определений не установлено)"),
    "tekseport": ("https://obdcodeslist.com/code-data.html", "Разрешено повторное использование с атрибуцией"),
}
MAKES = {"CHEVY": "CHEVROLET", "MERCEDES": "MERCEDES-BENZ"}


def atomic_write(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
        temp = Path(handle.name)
    try:
        temp.write_bytes(data)
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)


def fetch(cache, refresh):
    cache.mkdir(parents=True, exist_ok=True)
    for name, url in FILES.items():
        path = cache / name
        if path.is_file() and not refresh:
            continue
        for attempt in range(3):
            try:
                request = Request(url, headers={"User-Agent": "DiagDoc Research Import/1.0"})
                with urlopen(request, timeout=30) as response:
                    data = response.read(LIMIT + 1)
                if len(data) > LIMIT:
                    raise ValueError(f"{name} exceeds the source size limit")
                atomic_write(path, data)
                break
            except HTTPError as exc:
                if attempt == 2 or (exc.code != 429 and exc.code < 500):
                    raise
            except (URLError, TimeoutError):
                if attempt == 2:
                    raise
            time.sleep(2**attempt)


def load_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def seed_data(path):
    with zipfile.ZipFile(path) as archive:
        index, drafts, examples = [
            json.loads(archive.read(name))
            for name in ("dtc_index.json", "dtc_ru_drafts.json", "editorial_examples.json")
        ]
        manifest = json.loads(archive.read("manifest.json"))
        for name, entries in (("dtc_index", index), ("dtc_ru_drafts", drafts)):
            lines = [json.loads(line) for line in archive.read(f"{name}.jsonl").decode().splitlines() if line]
            csv_rows = list(csv.DictReader(io.StringIO(archive.read(f"{name}.csv").decode("utf-8-sig"))))
            if lines != entries or [row["code"] for row in csv_rows] != [row["code"] for row in entries]:
                raise ValueError(f"{name}: JSON, JSONL and CSV disagree")
        with sqlite3.connect(":memory:") as db:
            db.deserialize(archive.read("diagdoc_seed.sqlite3"))
            for table, rows in (("dtc_index", index), ("dtc_drafts", drafts)):
                if {row[0] for row in db.execute(f"SELECT code FROM {table}")} != {item["code"] for item in rows}:
                    raise ValueError(f"{table}: SQLite and JSON disagree")
            if db.execute("PRAGMA quick_check").fetchone()[0] != "ok":
                raise ValueError("Invalid SQLite seed")
        if any(item.get("publish_ready") is not False for item in index + drafts + examples):
            raise ValueError("Expected editorial candidates in the supplied archive")
        if (len(index), len(drafts)) != (manifest["index_count"], manifest["draft_count"]):
            raise ValueError("Seed manifest counts disagree")
        return index, drafts, examples


SCHEMA = """
PRAGMA foreign_keys=ON;
CREATE TABLE source (
  id TEXT PRIMARY KEY, url TEXT NOT NULL, license_note TEXT NOT NULL
);
CREATE TABLE dtc (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL, scope TEXT NOT NULL, make TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL, content_status TEXT NOT NULL DEFAULT 'imported',
  verification_status TEXT NOT NULL DEFAULT 'unverified',
  UNIQUE(code, scope, make)
);
CREATE TABLE evidence (
  dtc_id INTEGER NOT NULL REFERENCES dtc(id),
  source_id TEXT NOT NULL REFERENCES source(id),
  reference TEXT NOT NULL,
  title_en TEXT, title_ru TEXT, title_signature TEXT,
  reserved INTEGER NOT NULL,
  details TEXT NOT NULL,
  PRIMARY KEY(dtc_id, source_id, reference)
);
CREATE INDEX dtc_code ON dtc(code);
CREATE VIEW review_queue AS
SELECT d.*, count(e.source_id) AS evidence_count,
       count(DISTINCT CASE WHEN e.reserved=0 THEN e.title_signature END) AS english_variants,
       max(e.reserved) AS reserved_in_source,
       max(CASE WHEN e.title_ru IS NOT NULL THEN 1 ELSE 0 END) AS has_russian_draft,
       count(e.title_en) + count(e.title_ru) = 0 AS missing_definition
FROM dtc d JOIN evidence e ON e.dtc_id=d.id GROUP BY d.id;
"""


class Research:
    def __init__(self, db):
        self.db = db
        self.ids = {}
        self.counts = Counter()

    def add(self, code, scope, make, source, ref, item, title_en=None, title_ru=None):
        code = str(code).strip().upper()
        if not CODE.fullmatch(code):
            self.counts["invalid_rows"] += 1
            return
        title_en = title_en.strip() if isinstance(title_en, str) else None
        title_ru = title_ru.strip() if isinstance(title_ru, str) else None
        if not title_ru:
            title_ru = None
        key = (code, scope, make)
        if key not in self.ids:
            cursor = self.db.execute(
                "INSERT INTO dtc(code,scope,make,category) VALUES (?,?,?,?)", (*key, code[0]),
            )
            self.ids[key] = cursor.lastrowid
        else:
            self.counts["merged_rows"] += 1
        signature = " ".join(re.findall(r"[a-z0-9]+", title_en.lower())) if title_en else None
        if signature:
            signature = re.sub(r"\b(bank|sensor|stage|cylinder) ([0-9]+)\b", r"\1\2", signature)
        cursor = self.db.execute(
            "INSERT OR IGNORE INTO evidence VALUES (?,?,?,?,?,?,?,?)",
            (self.ids[key], source, ref, title_en or None, title_ru, signature,
             int(bool(title_en and RESERVED.search(title_en))), json.dumps(item, ensure_ascii=False)),
        )
        self.counts["evidence_rows" if cursor.rowcount else "duplicate_evidence"] += 1


def ingest(db, seed, cache, seed_only):
    db.executescript(SCHEMA)
    db.executemany("INSERT INTO source VALUES (?,?,?)", (
        (key, *metadata) for key, metadata in SOURCES.items() if not seed_only or key == "seed"
    ))
    research = Research(db)
    index, drafts, examples = seed
    ob = [] if seed_only else load_json(cache / "obdex.json")
    # Treat a reported generic scope as a candidate. An unlabelled identifier alone never establishes scope.
    generic = {item["code"] for item in ob}
    for rows, label in ((index, "identifier"), (drafts, "translation"), (examples, "editorial")):
        for item in rows:
            code = item["code"]
            research.add(code, "generic_candidate" if code in generic else "unclassified", "", "seed", label, item, title_ru=item.get("title_ru"))
    if seed_only:
        return research

    for item in ob:
        research.add(item["code"], "generic_candidate", "", "obdex", "dataset", item, title_en=item["title"]["en"])
    for item in load_json(cache / "tekseport.json"):
        research.add(item["code"], "generic_candidate" if item["code"] in generic else "unclassified",
                     "", "tekseport", "dataset", item, title_en=item["description"])
    with sqlite3.connect((cache / "wal33d.sqlite3").resolve().as_uri() + "?mode=ro", uri=True) as upstream:
        upstream.row_factory = sqlite3.Row
        for row in upstream.execute("SELECT * FROM dtc_definitions WHERE locale='en' ORDER BY code,manufacturer"):
            item = dict(row)
            code = item["code"].upper()
            make = item["manufacturer"].strip().upper()
            if item["is_generic"]:
                scope, make = ("generic_candidate" if code in generic else "unclassified"), ""
            elif make in {"OTHER", "GENERIC", ""}:
                scope, make = "oem_unattributed", ""
            else:
                scope, make = "oem_candidate", MAKES.get(make, make)
            research.add(code, scope, make, "wal33d", item["source_file"] or "dataset", item, title_en=item["description"])
    return research


def count_by(db, sql):
    return dict(db.execute(sql))


def sha256(path):
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", required=True, type=Path)
    parser.add_argument("--output", type=Path, default=ROOT / ".dtc-research")
    parser.add_argument("--refresh", action="store_true", help="Download current upstream snapshots before importing")
    parser.add_argument("--seed-only", action="store_true")
    args = parser.parse_args()
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    cache = output / "cache"
    seed = seed_data(args.archive)
    if not args.seed_only:
        fetch(cache, args.refresh)
        if load_json(cache / "obdex-meta.json")["license"] != "CC0-1.0":
            raise ValueError("Check OBDex license before importing")
        if "MIT License" not in (cache / "wal33d-license.txt").read_text(encoding="utf-8"):
            raise ValueError("Check Wal33D license before importing")
        if "including commercially" not in (cache / "tekseport-license.txt").read_text(encoding="utf-8"):
            raise ValueError("Check tekseport reuse terms before importing")
    with tempfile.TemporaryDirectory(dir=output) as temporary:
        target = Path(temporary) / "research.sqlite3"
        db = sqlite3.connect(target)
        try:
            with db:
                research = ingest(db, seed, cache, args.seed_only)
                db.execute("""
                    UPDATE dtc SET content_status = CASE
                        WHEN english_variants > 1 OR reserved_in_source = 1 THEN 'needs_review'
                        WHEN has_russian_draft = 1 THEN 'draft'
                        ELSE 'imported'
                    END FROM review_queue WHERE dtc.id = review_queue.id
                """)
                if db.execute("PRAGMA quick_check").fetchone()[0] != "ok":
                    raise ValueError("SQLite integrity check failed")
                stats = {
                    "archive": {"identifiers": len(seed[0]), "russian_drafts": len(seed[1]), "editorial_examples": len(seed[2]), "publish_ready": 0},
                    "identities": len(research.ids),
                    "unique_codes": db.execute("SELECT count(DISTINCT code) FROM dtc").fetchone()[0],
                    "duplicate_evidence": 0,
                    "invalid_rows": 0,
                    **research.counts,
                    "by_scope": count_by(db, "SELECT scope,count(*) FROM dtc GROUP BY scope"),
                    "by_status": count_by(db, "SELECT content_status,count(*) FROM dtc GROUP BY content_status"),
                    "by_category": count_by(db, "SELECT category,count(*) FROM dtc GROUP BY category"),
                    "oem_by_make": count_by(db, "SELECT make,count(*) FROM dtc WHERE scope='oem_candidate' GROUP BY make ORDER BY make"),
                    "sources": count_by(db, "SELECT source_id,count(*) FROM evidence GROUP BY source_id"),
                    "english_variants_to_review": db.execute("SELECT count(*) FROM review_queue WHERE english_variants > 1").fetchone()[0],
                    "reserved_or_unused_in_source": db.execute("SELECT count(*) FROM review_queue WHERE reserved_in_source=1").fetchone()[0],
                    "with_russian_draft": db.execute("SELECT count(*) FROM review_queue WHERE has_russian_draft=1").fetchone()[0],
                    "missing_definition": db.execute("SELECT count(*) FROM review_queue WHERE missing_definition=1").fetchone()[0],
                    "archive_sha256": sha256(args.archive),
                    "hashes_sha256": {file.name: sha256(file)
                                      for file in sorted(cache.glob("*")) if file.name in FILES and not args.seed_only},
                }
        finally:
            db.close()
        target.replace(output / "research.sqlite3")
    body = json.dumps(stats, ensure_ascii=False, indent=2) + "\n"
    atomic_write(output / "import-stats.json", body.encode())
    print(body)


if __name__ == "__main__":
    main()
