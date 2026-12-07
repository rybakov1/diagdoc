#!/usr/bin/env python3
"""Verify metadata, canonical paths and internal links in the static export."""

import argparse
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import sys
from urllib.parse import unquote, urljoin, urlsplit
import xml.etree.ElementTree as ET


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.title = ""
        self.heading = ""
        self.headings = []
        self.canonicals = []
        self.meta = {}
        self.hrefs = set()
        self.structured = []
        self.json_text = None
        self.text_target = None
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag in {"title", "h1", "h2"}:
            self.text_target = tag
            if tag == "h2":
                self.headings.append("")
        if tag == "script" and attrs.get("type") == "application/ld+json":
            self.json_text = ""
        if tag == "a" and attrs.get("href"):
            self.hrefs.add(attrs["href"])
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))
        if tag == "meta" and attrs.get("name"):
            self.meta[attrs["name"]] = attrs.get("content", "")

    def handle_endtag(self, tag):
        if tag == "script" and self.json_text is not None:
            self.structured.append(json.loads(self.json_text))
            self.json_text = None
        if tag == self.text_target:
            self.text_target = None

    def handle_data(self, data):
        if self.text_target == "title":
            self.title += data
        if self.text_target == "h1":
            self.heading += data
        if self.text_target == "h2":
            self.headings[-1] += data
        if self.json_text is not None:
            self.json_text += data


def sitemap(root):
    return [node.text for node in ET.parse(root / "sitemap.xml").findall(".//{*}loc")]


def route_file(root, url):
    path = root / unquote(urlsplit(url).path).lstrip("/")
    if path.is_file():
        return path
    pretty = path / "index.html"
    return pretty if pretty.is_file() else path.with_suffix(".html")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path)
    parser.add_argument("--baseline", type=Path)
    args = parser.parse_args()
    root = args.export
    urls = sitemap(root)
    published = set(urls)
    before = set(sitemap(args.baseline)) if args.baseline else set()
    origin = urlsplit(urls[0]).netloc
    sitemap_url = urljoin(urls[0], "/sitemap.xml")
    errors = []
    titles = Counter()
    checked_targets = set()
    checked_links = 0
    outgoing_links = {}
    excluded = {"/privacy/", "/codes/sources/", "/references/symptom/hard-start/"}
    if len(urls) != len(published):
        errors.append("Duplicate sitemap URLs")
    if missing := sorted(url for url in before - published if urlsplit(url).path not in excluded):
        errors.append(f"{len(missing)} baseline URLs removed: {missing}")
    if leaked := sorted(url for url in published if urlsplit(url).path in excluded):
        errors.append(f"Excluded URLs in sitemap: {leaked}")
    robots = (root / "robots.txt").read_text(encoding="utf-8")
    if f"Sitemap: {sitemap_url}" not in robots or "Disallow: /\n" in robots:
        errors.append("robots.txt does not advertise an open sitemap")
    if "Clean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&yclid /" not in robots or "Disallow: /*?*" in robots:
        errors.append("Tracking parameters should use Clean-param and remain crawlable for canonical detection")
    for url in urls:
        path = route_file(root, url)
        if not path.is_file() or path.suffix != ".html":
            errors.append(f"Missing HTML for {url}")
            continue
        page = Page(path)
        url_path = urlsplit(url).path
        if (page.canonicals != [url] or "noindex" in page.meta.get("robots", "").lower()
                or not all(value.strip() for value in (page.title, page.heading, page.meta.get("description", "")))):
            errors.append(f"Incomplete or inconsistent SEO metadata for {url}")
        if url_path != "/":
            breadcrumbs = [item for item in page.structured if item.get("@type") == "BreadcrumbList"]
            if len(breadcrumbs) != 1 or breadcrumbs[0]["itemListElement"][-1]["item"] != url:
                errors.append(f"Missing or inconsistent breadcrumbs for {url}")
        if url_path.startswith(("/algorithms/", "/checks/")) and url_path.count("/") > 2:
            if not any(item.get("@type") == "TechArticle" for item in page.structured):
                errors.append(f"Missing TechArticle for {url}")
        if {"/settings/", "/editor/"} & page.hrefs:
            errors.append(f"Editor or settings link on indexable public page {url}")
        titles[page.title] += 1
        outgoing_links[urlsplit(url).path] = set()
        for href in page.hrefs:
            target = urlsplit(urljoin(url, href))
            if target.scheme not in {"https", "http"} or target.netloc != origin:
                continue
            outgoing_links[urlsplit(url).path].add(target.path)
            checked_links += 1
            if target.path not in checked_targets:
                checked_targets.add(target.path)
                if not route_file(root, target.path).is_file():
                    errors.append(f"Broken link {href} at {url}")
    errors.extend(f"Duplicate title {title!r}" for title, count in titles.items() if count > 1)

    search_file = root / "search" / "index.json"
    search = json.loads(search_file.read_text(encoding="utf-8"))
    if any(urljoin(urls[0], row["href"]) not in published for row in search):
        errors.append("Search links to a URL outside the sitemap")
    for row in search:
        if row.get("code") and row["type"] in {"code", "brand"}:
            group_path = f"/codes/group/{row['code'][0].lower()}/"
            if row["href"] not in outgoing_links.get(group_path, ()):
                errors.append(f"{row['href']} is missing from {group_path}")
    if any((root / forbidden).exists() for forbidden in ("research.sqlite3", ".dtc-research", "obdex.json")):
        errors.append("Private research data copied to static export")
    for name in ("/diagnosis/", "/references/dtc/p0171/", "/codes/p0301/"):
        if urljoin(urls[0], name) in published:
            errors.append(f"Noncanonical or noindex URL in sitemap: {name}")
    for path in ("/diagnosis/", "/editor/", "/settings/", "/privacy/", "/codes/sources/", "/search/"):
        page = Page(route_file(root, path))
        if "noindex" not in page.meta.get("robots", "").lower():
            errors.append(f"{path} should have noindex")
    for path, target in (
        ("/references/dtc/p0171/", "/codes/p0171/"),
        ("/codes/p0301/", "/references/dtc/p0301/"),
        ("/references/symptom/hard-start/", "/symptoms/hard-start/"),
    ):
        page = Page(route_file(root, path))
        if page.canonicals != [urljoin(urls[0], target)]:
            errors.append(f"Wrong canonical for {path}")
    p0301 = Page(route_file(root, "/references/dtc/p0301/"))
    if not {"Основные причины неисправности", "Можно ли продолжать движение", "Пошаговая диагностика"} <= set(p0301.headings):
        errors.append("The P0301 article is missing diagnostic sections")

    before_sections = Counter(urlsplit(url).path.split("/")[1] or "home" for url in before)
    current_sections = Counter(urlsplit(url).path.split("/")[1] or "home" for url in published)
    report = {
        "indexable_urls": len(published), "baseline_indexable_urls": len(before) if args.baseline else None,
        "added_urls": len(published - before) if args.baseline else None,
        "removed_urls": len(before - published) if args.baseline else None,
        "internal_links_checked": checked_links, "unique_link_targets_checked": len(checked_targets),
        "search_rows": len(search), "search_index_bytes": search_file.stat().st_size,
        "sitemap_by_section_before": dict(sorted(before_sections.items())),
        "sitemap_by_section": dict(sorted(current_sections.items())),
        "errors": errors,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))
    sys.exit(bool(errors))


if __name__ == "__main__":
    main()
