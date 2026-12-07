import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sitemap from "../src/app/sitemap";
import { GET as searchIndex } from "../src/app/search/index.json/route";
import { matchResults, type SearchResult } from "../src/components/platform/diagnostic-search";
import { lookupSources } from "../src/components/platform/dtc-source-lookup";
import { codes } from "../src/data/content";
import { drivetrainMonitorCodes } from "../src/data/dtc-drivetrain-monitors";
import { engineMonitorCodes } from "../src/data/dtc-engine-monitors";
import { systemMonitorCodes } from "../src/data/dtc-system-monitors";
import { components, editorialCodes, editorialGuides, editorialIndicators, editorialSymptoms, pids } from "../src/data/encyclopedia-content";
import { generalCodePath } from "../src/data/general-codes";
import { diagnosticMakes, makeCodePath, makeCodes } from "../src/data/make-codes";
import { vehicleCases, vehicleGuides, vehiclePath } from "../src/data/vehicle-guides";
import { reviewedMakeCodes } from "../src/data/verified-make-codes";
import { contentSchema } from "../src/lib/content-schema";
import { parseDiagnosticQuery } from "../src/lib/diagnostic-query";

const codePattern = /^[PBCU][0-3][0-9A-F]{3}$/;
const pathOf = (url: string) => new URL(url, "https://diagdoc.ru").pathname;
const readSource = (name: string) => readFileSync(`public/dtc-sources/${name}.json`, "utf8");

async function main() {
  const pages = sitemap().map(({ url }) => pathOf(url));
  const publicPaths = new Set(pages);
  assert.equal(pages.length, publicPaths.size, "Duplicate canonical paths");
  assert(!publicPaths.has("/diagnosis/") && !publicPaths.has("/references/dtc/p0171/"));
  assert(publicPaths.has("/references/dtc/p0101/") && !publicPaths.has("/codes/p0101/"), "P0101 moved from its established canonical URL");
  assert(publicPaths.has("/references/dtc/p0301/") && !publicPaths.has("/codes/p0301/"), "P0301 moved from its established canonical URL");
  assert(publicPaths.has("/symptoms/hard-start/") && !publicPaths.has("/references/symptom/hard-start/"));
  const publishedBodies = new Set<string>();
  const collections = [
    ["codes", editorialCodes], ["guides", editorialGuides], ["symptoms", editorialSymptoms],
    ["dashboard", editorialIndicators], ["components", components], ["pids", pids],
  ] as const;
  for (const [section, items] of collections) {
    for (const item of items) {
      const { slug, sections, related } = contentSchema.parse(item);
      assert.equal(item.status, "published");
      assert(publicPaths.has(section === "codes" ? generalCodePath(slug) : `/${section}/${slug}/`));
      const body = sections.flatMap(entry => entry.paragraphs).join(" ");
      assert(!publishedBodies.has(body), `Duplicated article body for ${slug}`);
      publishedBodies.add(body);
      for (const { href } of related) assert(publicPaths.has(pathOf(href)), `Missing link ${href} in ${slug}`);
    }
  }
  assert.equal(new Set(codes.map(({ code }) => code)).size, codes.length);
  assert.equal(new Set(editorialCodes.map(({ code }) => code)).size, editorialCodes.length, "Duplicate editorial code");
  assert.equal(new Set(makeCodes.map(makeCodePath)).size, makeCodes.length, "Duplicate make/code identity");
  for (const item of reviewedMakeCodes) {
    assert(codePattern.test(item.code));
    assert(item.title.trim() && item.applicability.trim() && item.decision.trim() && item.updatedAt);
    assert(item.checks.length >= 2 && item.symptoms.length > 0 && item.sources.length > 0);
    assert(item.sources.every(source => new URL(source.url).protocol === "https:"));
    assert(publicPaths.has(makeCodePath(item)));
  }
  for (const vehicle of vehicleGuides) {
    assert(publicPaths.has(vehiclePath(vehicle)) && vehicle.codeNotes.length > 0);
    assert.equal(vehicleCases(vehicle).length, vehicle.codeNotes.length, `Missing code for ${vehicle.model}`);
  }
  for (const { logo } of Object.values(diagnosticMakes)) readFileSync(`public/brands/${logo}.svg`);

  const results: SearchResult[] = await searchIndex().json();
  assert.equal(new Set(results.map(row => row.href)).size, results.length, "Duplicate search result paths");
  for (const row of results) assert(publicPaths.has(row.href), `Search points to a noncanonical path ${row.href}`);
  for (const query of ["P0420", "p0420", "Р0420", "Р-0-4-2-0", "Ошибка 0420"]) {
    assert.equal(matchResults(query, results)[0]?.code, "P0420", query);
  }
  assert.deepEqual(parseDiagnosticQuery("С0035:0F").codes, ["c0035"]);
  const prefixResults = matchResults("P04", results);
  assert(prefixResults.length > 1 && prefixResults.every(row => [row.code, ...(row.relatedCodes ?? [])].some(code => code?.startsWith("P04"))));
  const chassisResults = matchResults("C", results, "C");
  assert(chassisResults.length && chassisResults.every(row => row.code?.startsWith("C")));
  assert(matchResults("System Too Rich", results).some(row => row.code === "P0172"));
  assert(matchResults("Низкая эффективность катализатора", results).some(row => row.code === "P0420"));
  assert(matchResults("Троит двигатель", results).some(row => row.href === "/references/symptom/rough-engine/"));
  assert(matchResults("Ошибка ABS", results).length > 0);
  assert(matchResults("Датчик коленвала", results).length > 0);
  assert.equal(matchResults("mazda p0126", results)[0]?.href, "/codes/mazda/p0126/");
  assert.equal(matchResults("P0126", results, "P", "Mazda")[0]?.href, "/codes/mazda/p0126/");
  assert.equal(matchResults("P0126", results, "U", "Mazda").length, 0);

  const manifest: {prefixes: string[]; sources: Record<string, { url: string }>} = JSON.parse(readSource("sources"));
  assert.equal(manifest.prefixes.length, new Set(manifest.prefixes).size);
  const sourceCodes = new Set<string>();
  const sourcePages = new Map<string, Set<string>>();
  for (const prefix of manifest.prefixes) {
    const shard: Record<string, Record<string, number>> = JSON.parse(readSource(prefix.toLowerCase()));
    for (const [code, sources] of Object.entries(shard)) {
      assert(codePattern.test(code) && code.startsWith(prefix) && !sourceCodes.has(code));
      assert(Object.keys(sources).length > 0);
      sourceCodes.add(code);
      sourcePages.set(code, new Set());
      for (const [source, page] of Object.entries(sources)) {
        assert(manifest.sources[source] && Number.isInteger(page) && page > 0);
        sourcePages.get(code)!.add(`${manifest.sources[source].url}#page=${page}`);
      }
    }
  }
  for (const article of [...engineMonitorCodes, ...systemMonitorCodes, ...drivetrainMonitorCodes]) {
    assert(article.sources.every(source => sourcePages.get(article.code)?.has(source.url)), `No verified factory row for ${article.code}`);
  }
  const fetchCalls: string[] = [];
  globalThis.fetch = async (input) => {
    assert.equal(typeof input, "string");
    const path = String(input);
    fetchCalls.push(path);
    return new Response(readSource(path.split("/").at(-1)!.replace(/\.json$/, "")));
  };
  assert.equal((await lookupSources("Ошибка Р0420"))[0]?.code, "P0420");
  assert.deepEqual(fetchCalls, ["/dtc-sources/sources.json", "/dtc-sources/p0.json"]);
  assert((await lookupSources("P04", "P", "Ford")).every(row => row.links.every(link => link.label.startsWith("Ford"))));
  assert.equal(fetchCalls.length, 2, "Source lookups should reuse the downloaded shard");
  assert.equal((await lookupSources("P0420", "U")).length, 0);
  console.log(JSON.stringify({
    sitemap: publicPaths.size, validated_editorial_articles: publishedBodies.size + reviewedMakeCodes.length,
    vehicle_guides: vehicleGuides.length, search_rows: results.length, source_codes: sourceCodes.size,
  }));
}

void main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
