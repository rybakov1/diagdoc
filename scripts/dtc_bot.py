#!/usr/bin/env python3
"""Собирает локальную редакционную очередь DiagDoc из бюллетеней NHTSA."""

import argparse
import csv
import hashlib
import io
import json
import re
import sys
import tempfile
import time
import zipfile
from collections import Counter
from dataclasses import dataclass, field
from datetime import date
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from pypdf import PdfReader
from pypdf.errors import PdfReadError


NHTSA = "https://static.nhtsa.gov"
ARCHIVE_ROOT = f"{NHTSA}/odi/ffdd/tsbs"
PDF_ROOT = f"{NHTSA}/odi/tsbs"
DEFAULT_MAKES = ["FORD", "CHEVROLET", "KIA"]
CODE = re.compile(r"\b([PBCU][0-3][0-9A-F]{3})(?:[ -]?[0-9A-F]{2})?\b")
COMMUNICATION_ID = re.compile(r"[0-9]{8,9}")
DOCUMENT_NUMBER = re.compile(r"[A-Z0-9]+")
DTC_CONTEXT = re.compile(r"\b(?:DTCs?|diagnostic trouble codes?|fault codes?|trouble codes?)\b", re.I)
SECTION_HEADINGS = {
    label: re.compile(r"^\s*(?:" + headings + r")\s*[:.]?\s*$", re.I | re.M)
    for label, headings in {
        "applicability": "applicability|applied vehicles|applicable vehicles|models",
        "condition": "condition|condition/concern|issue|symptoms",
        "service_procedure": "service procedure|repair procedure|diagnostic procedure|inspection procedure",
    }.items()
}
PAGE_LIMIT = 150
PDF_LIMIT = 24 * 1024 * 1024
ARCHIVE_LIMIT = 64 * 1024 * 1024
INDEX_LIMIT = 2 * 1024**3
SCHEMA_VERSION = 1


@dataclass
class Bulletin:
    id: str
    number: str
    received: str
    issued: str
    replacement: str
    vehicles: set[tuple[str, str, str]] = field(default_factory=set)
    codes: set[str] = field(default_factory=set)

    def metadata(self):
        return {
            "nhtsa_id": self.id,
            "bulletin_number": self.number,
            "added_to_nhtsa": self.received,
            "issued": self.issued,
            "replacement_bulletin_number": self.replacement or None,
            "vehicles_from_index": [
                {"make": make, "model": model, "model_year": int(year) if year.isdigit() and year != "9999" else None}
                for make, model, year in sorted(self.vehicles)
            ],
            "codes_from_index": sorted(self.codes),
        }


def download(url, limit):
    request = Request(url, headers={"User-Agent": "DiagDoc-DTC-Collector/1.0"})
    with urlopen(request, timeout=20) as response:
        content = response.read(limit + 1)
    if len(content) > limit:
        raise ValueError(f"Файл превышает лимит {limit // 1024**2} МБ: {url}")
    return content


def load_index(local_archive, archive_year):
    if local_archive:
        if local_archive.suffix.lower() != ".zip":
            if local_archive.stat().st_size > INDEX_LIMIT:
                raise ValueError("Локальная таблица TSBS превышает лимит размера")
            return local_archive, local_archive.name
        with local_archive.open("rb") as stream:
            data = stream.read(ARCHIVE_LIMIT + 1)
        if len(data) > ARCHIVE_LIMIT:
            raise ValueError("Локальная выгрузка превышает лимит размера")
        return data, local_archive.name

    start = archive_year - archive_year % 5
    latest = f"{ARCHIVE_ROOT}/TSBS_RECEIVED_{start}-{archive_year}.zip"
    try:
        return download(latest, ARCHIVE_LIMIT), latest
    except HTTPError as error:
        if error.code != 404:
            raise
    # The new yearly archive may be absent early in January.
    previous_year = archive_year - 1
    previous_start = previous_year - previous_year % 5
    previous = f"{ARCHIVE_ROOT}/TSBS_RECEIVED_{previous_start}-{previous_year}.zip"
    return download(previous, ARCHIVE_LIMIT), previous


def read_bulletins(data, makes, requested_ids):
    if isinstance(data, Path):
        with data.open("rb") as table:
            return parse_tsv(table, makes, requested_ids)
    reader = io.BytesIO(data)
    if not zipfile.is_zipfile(reader):
        return parse_tsv(reader, makes, requested_ids)
    with zipfile.ZipFile(reader) as archive:
        tables = [
            item for item in archive.infolist()
            if not item.is_dir() and Path(item.filename).name.upper().startswith(("TSBS", "FLAT_TSBS"))
            and Path(item.filename).suffix.lower() in {".txt", ".tsv"}
        ]
        if len(tables) != 1:
            raise ValueError("В ZIP ожидается одна таблица TSBS в формате TSV")
        if tables[0].file_size > INDEX_LIMIT:
            raise ValueError("Таблица TSBS превышает лимит размера")
        with archive.open(tables[0]) as table:
            return parse_tsv(table, makes, requested_ids)


def parse_tsv(stream, makes, requested_ids):
    bulletins = {}
    recognized_rows = 0
    with io.TextIOWrapper(stream, encoding="utf-8-sig", errors="replace", newline="") as text:
        for row in csv.reader(text, delimiter="\t", quoting=csv.QUOTE_NONE):
            if len(row) != 14:
                continue
            nhtsa_id = row[0].strip()
            if not COMMUNICATION_ID.fullmatch(nhtsa_id):
                continue
            recognized_rows += 1
            make = row[7].strip().upper()
            if (makes and make not in makes) or (requested_ids and nhtsa_id not in requested_ids):
                continue
            replacement, received, number, issued = (item.strip() for item in row[1:5])
            model, year = (item.strip() for item in row[8:10])
            bulletin = bulletins.setdefault(nhtsa_id, Bulletin(nhtsa_id, number, received, issued, replacement))
            bulletin.vehicles.add((make, model, year))
            bulletin.codes.update(CODE.findall(row[13].upper()))
    if recognized_rows == 0:
        raise ValueError("Не найдено строк в 14-колоночном формате NHTSA TSBS")
    return sorted(
        (bulletin for bulletin in bulletins.values() if bulletin.codes or bulletin.id in requested_ids),
        key=lambda bulletin: (bulletin.received, bulletin.issued, bulletin.id),
        reverse=True,
    )


def pdf_urls(bulletin):
    years = dict.fromkeys(
        int(value[:4]) for value in (bulletin.received, bulletin.issued)
        if re.fullmatch(r"[0-9]{8}", value) and 1995 <= int(value[:4]) <= 2100
    )
    for year in years:
        for suffix in ("0001", "9999"):
            yield f"{PDF_ROOT}/{year}/MC-{bulletin.id}-{suffix}.pdf"


def find_pdf(bulletin, local_dir):
    if local_dir:
        for filename in (f"{bulletin.id}.pdf", f"MC-{bulletin.id}-0001.pdf", f"MC-{bulletin.id}-9999.pdf"):
            path = local_dir / filename
            if path.is_file():
                with path.open("rb") as stream:
                    return stream.read(PDF_LIMIT + 1), filename, "local"
        return None, None, None
    for url in pdf_urls(bulletin):
        try:
            return download(url, PDF_LIMIT), url, "nhtsa"
        except HTTPError as error:
            if error.code != 404:
                raise
            time.sleep(0.15)
    return None, None, None


def number_pattern(number):
    parts = DOCUMENT_NUMBER.findall(number.upper())
    if parts and parts[0] == "TSB":
        parts = parts[1:]
    if sum(map(len, parts)) < 5:
        return None
    # PDF typography can use a different dash or put spaces around it.
    return re.compile(r"(?<![A-Z0-9])" + r"[\s/‑–—.\-]*".join(map(re.escape, parts)) + r"(?![A-Z0-9])")


def check_pdf(bulletin, data):
    if len(data) > PDF_LIMIT or not data.startswith(b"%PDF-"):
        raise ValueError("Получен неподходящий PDF")
    reader = PdfReader(io.BytesIO(data))
    expected_number = number_pattern(bulletin.number)
    number_pages = []
    code_pages = {}
    diagnostic_pages = {}
    section_pages = {key: [] for key in SECTION_HEADINGS}
    text_pages = 0
    for index in range(min(len(reader.pages), PAGE_LIMIT)):
        text = reader.pages[index].extract_text() or ""
        if not text.strip():
            continue
        text_pages += 1
        upper = text.upper()
        page = index + 1
        if expected_number and expected_number.search(upper):
            number_pages.append(page)
        for key, pattern in SECTION_HEADINGS.items():
            if pattern.search(text):
                section_pages[key].append(page)
        for match in CODE.finditer(upper):
            code = match.group(1)
            code_pages.setdefault(code, set()).add(page)
            context = text[max(0, match.start() - 150):match.end() + 50]
            if DTC_CONTEXT.search(context):
                diagnostic_pages.setdefault(code, set()).add(page)
    found = set(code_pages)
    candidates = bulletin.codes if bulletin.codes else set(diagnostic_pages)
    matched = candidates & found
    mentions = [
        {
            "code": code,
            "pages": sorted(code_pages[code]),
            "pages_with_dtc_context": sorted(diagnostic_pages.get(code, set())),
        }
        for code in sorted(matched)
    ]
    return {
        "bulletin_number_pages": number_pages,
        "pages_total": len(reader.pages),
        "pages_read": min(len(reader.pages), PAGE_LIMIT),
        "pages_with_text": text_pages,
        "section_pages": section_pages,
        "mentions": mentions,
        "codes_confirmed_in_dtc_context": sorted(matched & diagnostic_pages.keys()) if number_pages else [],
        "index_codes_not_found": sorted(bulletin.codes - found),
    }


def review_bulletin(bulletin, index_source, fingerprint, local_dir):
    result = {
        "schema_version": SCHEMA_VERSION,
        "publication_status": "draft",
        "fingerprint": fingerprint,
        "index_source": index_source,
        **bulletin.metadata(),
        "source": None,
    }
    try:
        data, location, kind = find_pdf(bulletin, local_dir)
        if data is None:
            return dict(result, verification="pdf_missing")
        result["source"] = {"kind": kind, "location": location, "sha256": hashlib.sha256(data).hexdigest()}
        result["evidence"] = check_pdf(bulletin, data)
    except (URLError, OSError, PdfReadError, ValueError) as error:
        return dict(result, verification="fetch_or_parse_error", error=str(error))

    evidence = result["evidence"]
    if not evidence["pages_with_text"]:
        status = "ocr_required"
    elif evidence["codes_confirmed_in_dtc_context"]:
        status = "code_and_bulletin_found"
    else:
        status = "needs_source_review"
    return dict(result, verification=status)


def atomic_write(path, text):
    with tempfile.NamedTemporaryFile(prefix=".pending-", dir=path.parent, delete=False) as stream:
        pending = Path(stream.name)
    try:
        pending.write_text(text, encoding="utf-8", newline="\n")
        pending.replace(path)
    finally:
        pending.unlink(missing_ok=True)


def write_report(output):
    names = {
        "code_and_bulletin_found": "Совпали номер бюллетеня и код в диагностическом контексте",
        "needs_source_review": "Нужна сверка с PDF",
        "pdf_missing": "PDF не найден",
        "ocr_required": "Требуется OCR",
        "fetch_or_parse_error": "Ошибка загрузки или извлечения",
    }
    rows = []
    for path in sorted(output.glob("[0-9]*.json"), reverse=True):
        item = json.loads(path.read_text(encoding="utf-8"))
        if item.get("schema_version") == SCHEMA_VERSION:
            rows.append(item)
    counts = Counter(item["verification"] for item in rows)
    report = [
        "# Очередь DiagDoc",
        "",
        "Проверьте рынок, точные двигатели, границы VIN, применимость и рекомендации производителя перед подготовкой статьи.",
        "",
        *(f"- {names[status]} — {counts[status]}" for status in names if counts[status]),
        "",
    ]
    for item in sorted(rows, key=lambda row: row["verification"] != "code_and_bulletin_found"):
        doc_id = item["nhtsa_id"]
        makes = ", ".join(sorted({vehicle["make"] for vehicle in item["vehicles_from_index"]}))
        evidence = item.get("evidence", {})
        confirmed_codes = set(evidence.get("codes_confirmed_in_dtc_context", []))
        codes = sorted(confirmed_codes) or item["codes_from_index"]
        title = f"{makes} · {', '.join(codes) or 'код уточняется'}"
        report.extend([f"## {title}", "", f"{names[item['verification']]} · [{doc_id}.json]({doc_id}.json)"])
        if item["source"] and item["source"]["kind"] == "nhtsa":
            report.append(f"[Оригинал PDF]({item['source']['location']})")
        for mention in evidence.get("mentions", []):
            pages = ", ".join(map(str, mention["pages"]))
            note = "" if mention["code"] in confirmed_codes else " (упоминание для ручной сверки)"
            report.append(f"- {mention['code']} — с. {pages}{note}")
        report.append("")
    atomic_write(output / "queue.md", "\n".join(report))


def run(args):
    csv.field_size_limit(2 * 1024 * 1024)
    data, index_source = load_index(args.archive, args.archive_year)
    makes = {make.strip().upper() for make in args.make if make.strip()} if args.make else set(DEFAULT_MAKES)
    requested_ids = set(args.id or [])
    if requested_ids and not args.make:
        makes.clear()
    bulletins = read_bulletins(data, makes, requested_ids)
    missing_ids = requested_ids - {bulletin.id for bulletin in bulletins}
    if missing_ids:
        missing = ", ".join(sorted(missing_ids))
        raise ValueError(f"NHTSA ID не найден в выбранной выгрузке с указанными фильтрами: {missing}")
    args.output.mkdir(parents=True, exist_ok=True)
    print(f"Кандидаты в индексе: {len(bulletins)}", flush=True)
    processed = 0
    for bulletin in bulletins:
        path = args.output / f"{bulletin.id}.json"
        previous = json.loads(path.read_text(encoding="utf-8")) if path.is_file() else {}
        payload = json.dumps(bulletin.metadata(), sort_keys=True, ensure_ascii=False).encode("utf-8")
        fingerprint = hashlib.sha256(payload).hexdigest()
        unchanged = previous.get("schema_version") == SCHEMA_VERSION and previous.get("fingerprint") == fingerprint
        if unchanged and not (args.recheck or (args.retry and previous.get("verification") != "code_and_bulletin_found")):
            continue
        result = review_bulletin(bulletin, index_source, fingerprint, args.pdf_dir)
        atomic_write(path, json.dumps(result, ensure_ascii=False, indent=2) + "\n")
        print(f"{bulletin.id} {result['verification']}", flush=True)
        processed += 1
        if processed >= args.limit:
            break
    write_report(args.output)
    print(f"Обработано за запуск: {processed}. Отчёт: {args.output / 'queue.md'}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--make", action="append", help="Марка, можно повторить. По умолчанию Ford, Chevrolet и Kia.")
    parser.add_argument("--id", action="append", help="Обработать конкретный NHTSA ID, можно повторить.")
    parser.add_argument("--limit", type=int, default=10, help="Сколько новых документов обработать за запуск.")
    parser.add_argument("--archive-year", type=int, default=date.today().year, help="Последний год выгрузки NHTSA.")
    parser.add_argument("--archive", type=Path, help="Путь к локальной выгрузке TSBS ZIP или TSV.")
    parser.add_argument("--pdf-dir", type=Path, help="Брать PDF только из указанной папки.")
    parser.add_argument("--output", type=Path, default=Path(".dtc-bot"), help="Папка очереди, по умолчанию .dtc-bot.")
    parser.add_argument("--retry", action="store_true", help="Повторить попытку для документов без подтверждения.")
    parser.add_argument("--recheck", action="store_true", help="Повторно проверить и ранее совпавшие документы.")
    args = parser.parse_args()
    if args.limit < 1:
        parser.error("--limit должен быть больше нуля")
    if args.id and not all(map(COMMUNICATION_ID.fullmatch, args.id)):
        parser.error("--id должен содержать 8 или 9 цифр")
    if not 1995 <= args.archive_year <= 2100:
        parser.error("--archive-year вне поддерживаемого диапазона")
    try:
        run(args)
    except (OSError, ValueError, URLError, zipfile.BadZipFile, csv.Error) as error:
        print(f"Ошибка: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
