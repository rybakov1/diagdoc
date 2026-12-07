#!/usr/bin/env python3
"""Prepare a private editorial queue from the public catalog and factory references."""

import argparse
from collections import Counter
from contextlib import closing
import json
from pathlib import Path
import sqlite3


ROOT = Path(__file__).resolve().parents[1]
RESEARCH = ROOT / ".dtc-research"


def load_json(file):
    return json.loads(file.read_text(encoding="utf-8-sig"))


def read_factory_index():
    directory = ROOT / "public" / "dtc-sources"
    manifest = load_json(directory / "sources.json")
    return manifest["sources"], {
        code: locations
        for prefix in manifest["prefixes"]
        for code, locations in load_json(directory / f"{prefix.lower()}.json").items()
    }


def editorial_candidates(search, database):
    entries = load_json(search)
    public = {item["code"] for item in entries if item["type"] == "code"}
    factory_sources, index = read_factory_index()
    uri = database.resolve().as_uri() + "?mode=ro"
    with closing(sqlite3.connect(uri, uri=True)) as db:
        rows = db.execute("""
            SELECT code, english_variants, has_russian_draft
            FROM review_queue
            WHERE scope = 'generic_candidate' AND reserved_in_source = 0
        """).fetchall()
    candidates = []
    for code, variants, has_draft in rows:
        if code in public or code not in index:
            continue
        # Prefer standardized ranges. Full definitions and applicability still need human review.
        if code[1] not in ("02" if code[0] == "P" else "0"):
            continue
        references = [
            {"document": document, "page": page, "url": f"{factory_sources[document]['url']}#page={page}"}
            for document, page in index[code].items()
        ]
        has_monitor = any(factory_sources[ref["document"]]["make"] == "GM" for ref in references)
        candidates.append({
            "code": code,
            "status": "needs_editorial_review",
            "evidence": "factory_monitor_table" if has_monitor else "factory_code_table",
            "english_variants": variants,
            "has_russian_draft": bool(has_draft),
            "sources": references,
        })
    return public, sorted(
        candidates, key=lambda row: (
            row["english_variants"] > 1, row["evidence"] != "factory_monitor_table", -len(row["sources"]), row["code"],
        ),
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("search_index", type=Path, help="Path to the built out/search/index.json")
    parser.add_argument("--database", type=Path, default=RESEARCH / "research.sqlite3")
    parser.add_argument("--output", type=Path, default=RESEARCH / "editorial-queue.json")
    parser.add_argument("--limit", type=int, default=50)
    args = parser.parse_args()
    if args.limit < 1:
        parser.error("--limit must be positive")

    public, candidates = editorial_candidates(args.search_index, args.database)
    batch = candidates[:args.limit]
    stats = {
        "already_public_general_codes": len(public),
        "eligible_candidates": len(candidates),
        "selected_for_review": len(batch),
        "selected_by_evidence": dict(Counter(item["evidence"] for item in batch)),
        "selected_with_english_variants": sum(item["english_variants"] > 1 for item in batch),
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps({"stats": stats, "candidates": batch}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(stats, ensure_ascii=False))


if __name__ == "__main__":
    main()
