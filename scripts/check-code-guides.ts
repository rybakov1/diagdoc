// Quality gate for rewritten code cards in src/data/code-guides.
// Usage: npx tsx scripts/check-code-guides.ts [src/data/code-guides/<batch>.ts ...]
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import sitemap from "../src/app/sitemap";
import { makeCodePath, makeCodes } from "../src/data/make-codes";
import { contentSchema } from "../src/lib/content-schema";
import type { CodeGuide } from "../src/data/code-guides/shared";

const MIN_WORDS = 450;
const STEP_HEADING = /^(как провер|с чего нач|что провери|первые действия|как проводят диагностику|как подтвердить|как локализовать|как разделить причины|диагностика в сервисе)/i;
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

function sectionText(sections: CodeGuide["sections"]) {
  return sections.flatMap(entry => [entry.heading, ...entry.paragraphs, ...(entry.list ?? []), ...(entry.table ? [...entry.table.columns, ...entry.table.rows.flat()] : [])]);
}

function guideText(guide: CodeGuide) {
  return [
    guide.summary,
    ...sectionText(guide.sections),
    ...(guide.faq ?? []).flatMap(entry => [entry.question, entry.answer]),
    ...guide.advice.causes, guide.advice.driving,
  ];
}

function checkBrandGuides(publicPaths: Set<string>) {
  const paragraphs = new Map<string, string>();

  for (const item of makeCodes) {
    if (!item.advice && !item.sections && !item.faq) continue;
    const path = makeCodePath(item);
    const sections = item.sections ?? [];
    const faq = item.faq ?? [];
    const parsed = contentSchema.safeParse({
      ...item,
      slug: item.code.toLowerCase(),
      group: item.code[0],
      category: item.system,
      status: "needs_review",
      sections,
      related: item.related ?? [],
    });
    assert(parsed.success, `${path}: ${parsed.error?.message}`);
    assert(publicPaths.has(path), `Missing canonical URL ${path}`);
    assert(item.applicability.trim() && item.decision.trim() && item.vehicle.trim(), `${path}: missing scope or decision`);
    assert(item.sources.length > 0, `${path}: needs a source`);
    assert(item.checks.length >= 3 && item.symptoms.length > 0, `${path}: missing diagnostics or symptoms`);
    const advice = item.advice;
    assert(advice && advice.driving.trim() && advice.causes.length >= 3, `${path}: missing causes or driving advice`);
    assert(sections.length > 0 && faq.length >= 3, `${path}: missing brand details or FAQ`);
    for (const { href } of item.related ?? []) assert(publicPaths.has(new URL(href, "https://diagdoc.ru").pathname), `${path}: missing related page ${href}`);

    const parts = [item.summary, item.applicability, ...item.symptoms, ...item.checks, item.decision,
      ...advice.causes, advice.driving, ...sectionText(sections), ...faq.flatMap(({ question, answer }) => [question, answer])];
    assert(!parts.some(part => !part.trim() || /\[ПРОВЕРИТЬ\]|\bTODO\b|lorem ipsum/.test(part)), `${path}: empty text or review marker`);
    for (const paragraph of [...item.checks, ...sections.flatMap(({ paragraphs }) => paragraphs)]) {
      const owner = paragraphs.get(paragraph);
      assert(!owner || owner === path, `${path}: diagnostic text repeated from ${owner}`);
      paragraphs.set(paragraph, path);
    }
    console.log(`ok   ${path} ${words(parts.join(" "))} words`);
  }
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
  if (!process.argv.slice(2).length) checkBrandGuides(publicPaths);
  if (failed) process.exitCode = 1;
}

void main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
