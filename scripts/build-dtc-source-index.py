#!/usr/bin/env python3
"""Export an index of code locations in checked manufacturer PDFs."""

import argparse
from collections import Counter, defaultdict
import hashlib
import json
from pathlib import Path
import re

import pymupdf


ROOT = Path(__file__).resolve().parents[1]
SOURCES = {
    "ford2014dtc": (96, (64, 69), "Ford", "Справочник DTC, 2014",
                    "https://www.performanceparts.ford.com/download/boss302spdfs/2014/2014%20BOSS%20302S%20OBDII%20Codes.pdf"),
    "gm2018": (1589, (77, 81), "GM", "Таблицы мониторов, 2018, группа 03A",
               "https://gsi.ext.gm.com/gmspo/mode6/pdf/2018/18OBDG03A%20Engine%20Diagnostics.pdf"),
    "gm2019t": (850, (77, 81), "GM", "Таблицы мониторов, 2019, группа 03C",
                "https://gsi.ext.gm.com/gmspo/mode6/pdf/2019/19OBDG03C%20Diagnostics.pdf"),
    "gm2019b": (1950, (77, 81), "GM", "Таблицы мониторов, 2019, группа 03B",
                "https://gsi.ext.gm.com/gmspo/mode6/pdf/2019/19OBDG03B%20Diagnostics.pdf"),
}
CODE = re.compile(r"[PBCU][0-3][0-9A-F]{3}")
RESERVED = re.compile(r"\b(?:reserved|unused|not assigned|manufacturer controlled dtc)\b", re.I)


def code_rows(document, source, column):
    for page in document:
        words = [(pymupdf.Rect(word[:4]) * page.rotation_matrix, word[4]) for word in page.get_text("words")]
        if source.startswith("gm") and not any(
            word == "Fault" and column[0] <= box.x0 <= column[1] and box.y0 < 90
            for box, word in words
        ):
            continue
        for box, code in words:
            if not CODE.fullmatch(code) or not column[0] <= box.x0 <= column[1]:
                continue
            row = [text for candidate, text in words if abs(candidate.y0 - box.y0) < 3 and candidate != box]
            if RESERVED.search(" ".join(row)):
                continue
            if source.startswith("ford") and not any(len(word) > 3 for word in row):
                continue
            yield code, page.number + 1


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=ROOT / ".dtc-research/cache")
    parser.add_argument("--output", type=Path, default=ROOT / "public/dtc-sources")
    args = parser.parse_args()
    result = defaultdict(dict)
    stats = {}
    for key, (count, column, make, title, url) in SOURCES.items():
        file = args.cache / f"{key}.pdf"
        with file.open("rb") as stream:
            digest = hashlib.file_digest(stream, "sha256").hexdigest()
        with pymupdf.open(file) as document:
            if len(document) != count:
                raise ValueError(f"{key}: the upstream PDF changed. Recheck the DTC column and page count.")
            distinct = set()
            for code, page in code_rows(document, key, column):
                distinct.add(code)
                result[code].setdefault(key, page)
            if not distinct:
                raise ValueError(f"{key}: no rows matched the verified code column")
            stats[key] = {"codes": len(distinct), "pdf_sha256": digest, "make": make, "title": title, "url": url}
    shards = defaultdict(dict)
    for code, references in sorted(result.items()):
        shards[code[:2]][code] = references
    args.output.mkdir(parents=True, exist_ok=True)
    for prefix, rows in shards.items():
        write_json(args.output / f"{prefix.lower()}.json", rows)
    write_json(args.output / "sources.json", {
        "sources": {key: {field: value[field] for field in ("make", "title", "url")} for key, value in stats.items()},
        "prefixes": sorted(shards),
    })
    summary = {"unique_codes": len(result), "by_category": dict(Counter(code[0] for code in result)), "sources": stats}
    write_json(args.cache.parent / "source-index-stats.json", summary)
    print(json.dumps(summary, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
