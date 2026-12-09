"""Report new and changed sitemap URLs to Yandex through IndexNow.

Usage:
  python scripts/indexnow.py prepare out/sitemap.xml --previous https://diagdoc.ru/sitemap.xml --output indexnow-urls.txt
  python scripts/indexnow.py submit indexnow-urls.txt
  python scripts/indexnow.py submit --all out/sitemap.xml
"""
import argparse
import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import urlparse

KEY = "a0aca0a11280e845cf57bd9be3808887"
ENDPOINT = "https://yandex.com/indexnow"
BATCH = 10_000


def read_sitemap(source: str) -> dict[str, str]:
    if source.startswith(("http://", "https://")):
        request = urllib.request.Request(source, headers={"User-Agent": "diagdoc-indexnow"})
        with urllib.request.urlopen(request, timeout=30) as response:
            text = response.read().decode("utf-8")
    else:
        text = Path(source).read_text(encoding="utf-8")
    entries = {}
    for block in re.findall(r"<url>(.*?)</url>", text, re.S):
        loc = re.search(r"<loc>\s*([^<\s]+)\s*</loc>", block)
        lastmod = re.search(r"<lastmod>\s*([^<\s]+)\s*</lastmod>", block)
        if loc:
            entries[loc.group(1)] = lastmod.group(1) if lastmod else ""
    return entries


def prepare(args: argparse.Namespace) -> None:
    current = read_sitemap(args.sitemap)
    try:
        previous = read_sitemap(args.previous)
    except (urllib.error.URLError, OSError) as error:
        print(f"Previous sitemap unavailable ({error}); nothing is reported to avoid a full resubmission.")
        previous = current
    changed = [url for url, lastmod in current.items() if url not in previous or previous[url] != lastmod]
    Path(args.output).write_text("\n".join(changed) + ("\n" if changed else ""), encoding="utf-8")
    print(f"{len(changed)} new or changed URLs of {len(current)} written to {args.output}")


def submit(args: argparse.Namespace) -> None:
    urls = list(read_sitemap(args.source)) if args.all else [
        line.strip() for line in Path(args.source).read_text(encoding="utf-8").splitlines() if line.strip()
    ]
    if not urls:
        print("No URLs to submit.")
        return
    host = urlparse(urls[0]).netloc
    for start in range(0, len(urls), BATCH):
        batch = urls[start:start + BATCH]
        body = json.dumps({"host": host, "key": KEY, "keyLocation": f"https://{host}/{KEY}.txt", "urlList": batch}).encode()
        request = urllib.request.Request(ENDPOINT, data=body, headers={"Content-Type": "application/json; charset=utf-8"})
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                print(f"IndexNow accepted {len(batch)} URLs: HTTP {response.status}")
        except urllib.error.HTTPError as error:
            sys.exit(f"IndexNow rejected the batch: HTTP {error.code} {error.read().decode(errors='replace')}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    prep = commands.add_parser("prepare", help="compare the built sitemap with the published one")
    prep.add_argument("sitemap")
    prep.add_argument("--previous", required=True)
    prep.add_argument("--output", required=True)
    send = commands.add_parser("submit", help="send a URL list, or a whole sitemap with --all")
    send.add_argument("source")
    send.add_argument("--all", action="store_true")
    args = parser.parse_args()
    prepare(args) if args.command == "prepare" else submit(args)


if __name__ == "__main__":
    main()
