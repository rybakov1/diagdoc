// Quality gate for rewritten code cards in src/data/code-guides.
// Usage: npx tsx scripts/check-code-guides.ts [src/data/code-guides/<batch>.ts ...]
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import sitemap from "../src/app/sitemap";
import { contentSchema } from "../src/lib/content-schema";
import type { CodeGuide } from "../src/data/code-guides/shared";

const MIN_WORDS = 450;
const STEP_HEADING = /^(как провер|с чего нач|что провери|первые действия|как проводят диагностику|как подтвердить|как локализовать|как разделить причины|диагностика в сервисе)/i;
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

function guideText(guide: CodeGuide) {
  return [
    guide.summary,
    ...guide.sections.flatMap(entry => [entry.heading, ...entry.paragraphs, ...(entry.list ?? []), ...(entry.table ? [...entry.table.columns, ...entry.table.rows.flat()] : [])]),
    ...(guide.faq ?? []).flatMap(entry => [entry.question, entry.answer]),
    ...guide.advice.causes, guide.advice.driving,
  ];
}

async function main() {
  const dir = resolve("src/data/code-guides");
  const files = process.argv.slice(2).length
    ? process.argv.slice(2).map(file => resolve(file))
    : readdirSync(dir).filter(name => !["shared.ts", "index.ts"].includes(name)).map(name => resolve(dir, name));
  const publicPaths = new Set(sitemap().map(({ url }) => new URL(url).pathname));
  const seenParagraphs = new Map<string, string>();
  const seenSlugs = new Set<string>();
  const report: string[] = [];
  let failed = false;

  for (const file of files) {
    const module = await import(pathToFileURL(file).href);
    const guides = Object.values(module).find(Array.isArray) as CodeGuide[] | undefined;
    assert(guides, `${file} must export an array of CodeGuide`);
    for (const guide of guides) {
      const problems: string[] = [];
      const parsed = contentSchema.safeParse(guide);
      if (!parsed.success) problems.push(...parsed.error.issues.map(issue => `schema ${issue.path.join(".")}: ${issue.message}`));
      if (seenSlugs.has(guide.slug)) problems.push("duplicate slug");
      seenSlugs.add(guide.slug);
      if (guide.status !== "needs_review") problems.push("status must be needs_review");
      if (!guide.sections.some(entry => STEP_HEADING.test(entry.heading))) problems.push("no step section (Что проверить / Как проверить / Как проводят диагностику)");
      if ((guide.faq ?? []).length < 3) problems.push("needs at least 3 FAQ entries");
      if (guide.advice.causes.length < 3) problems.push("advice needs at least 3 causes");
      if (guide.summary.length > 220) problems.push(`summary is ${guide.summary.length} chars, keep it under 220`);
      for (const { href } of guide.related) if (!publicPaths.has(new URL(href, "https://diagdoc.ru").pathname)) problems.push(`missing related page ${href}`);
      const text = guideText(guide);
      if (text.some(value => /ПРОВЕРИТЬ|\bTODO\b|lorem ipsum/.test(value))) problems.push("contains a review marker");
      if (text.some(value => / %/.test(value))) problems.push("use a non-breaking space before %");
      const total = words(text.join(" "));
      if (total < MIN_WORDS) problems.push(`only ${total} words, minimum ${MIN_WORDS}`);
      for (const paragraph of guide.sections.flatMap(entry => [...entry.paragraphs, ...(entry.list ?? [])])) {
        if (paragraph.length < 60) continue;
        const owner = seenParagraphs.get(paragraph);
        if (owner && owner !== guide.slug) problems.push(`paragraph repeated from ${owner}: ${paragraph.slice(0, 60)}…`);
        seenParagraphs.set(paragraph, guide.slug);
      }
      report.push(`${problems.length ? "FAIL" : "ok  "} ${guide.code} ${total} words${problems.length ? "\n      - " + problems.join("\n      - ") : ""}`);
      failed ||= problems.length > 0;
    }
  }
  console.log(report.join("\n"));
  if (failed) process.exitCode = 1;
}

void main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});