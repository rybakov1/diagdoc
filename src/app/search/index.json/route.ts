import { generalCodes } from "@/data/general-codes";
import { guides, indicators, symptoms as symptomArticles } from "@/data/content";
import { components, pids } from "@/data/encyclopedia-content";
import { jacS5Aliases, jacS5Articles, jacS5Path, jacS5Summary } from "@/data/jac-s5";
import { diagnosticMakes, makeCodePath, makeCodes } from "@/data/make-codes";
import { psaCatalogPath, psaCodes } from "@/data/psa-codes";
import { psaCodeGuides } from "@/data/psa-code-guides";
import { vehicleGuides, vehiclePath } from "@/data/vehicle-guides";
import { psaSearchAliases, symptomKeywords } from "@/lib/diagnostic-query";
import { referenceSymptomPath } from "@/lib/code-links";
import { articles, cases, checks, symptoms } from "@/platform/seed";
import type { SearchResult } from "@/components/platform/diagnostic-search";

export const dynamic = "force-static";

export function GET() {
  const content = [
    { base: "guides", items: guides, type: "article" },
    { base: "dashboard", items: indicators, type: "indicator" },
    { base: "symptoms", items: symptomArticles, type: "symptom" },
    { base: "components", items: components, type: "article" },
    { base: "pids", items: pids, type: "article" },
  ] as const;
  const rows: SearchResult[] = [
    ...generalCodes.map(({ titleEn, keywords, ...item }) => ({ ...item, type: "code" as const, keywords: [titleEn, keywords].filter(Boolean).join(" ") })),
    ...psaCodes.map(item => ({
      type: "brand" as const, code: item.code, href: `${psaCatalogPath}${item.code.toLowerCase()}/`,
      title: psaCodeGuides[item.code]?.title ?? item.subject, summary: psaCodeGuides[item.code]?.summary ?? item.detail, system: item.system,
      makeName: "Peugeot и Citroën", makeAliases: psaSearchAliases,
    })),
    ...makeCodes.map(item => {
      const { name, aliases } = diagnosticMakes[item.make];
      return {
        type: "brand" as const, code: item.code, relatedCodes: item.relatedCodes, href: makeCodePath(item),
        title: item.title, summary: item.summary, system: item.system, keywords: item.vehicle,
        makeName: name, makeAliases: [name, ...aliases],
      };
    }),
    ...symptoms.filter(item => referenceSymptomPath(item.id).startsWith("/references/")).map(item => ({
      type: "symptom" as const, href: referenceSymptomPath(item.id), title: item.title,
      summary: item.summary, system: item.system, keywords: symptomKeywords(item.id),
    })),
    ...vehicleGuides.map(vehicle => ({
      type: "article" as const, href: vehiclePath(vehicle), title: `${diagnosticMakes[vehicle.make].name} ${vehicle.model}`,
      summary: vehicle.summary, keywords: diagnosticMakes[vehicle.make].aliases.join(" "),
    })),
    ...checks.map(item => ({ type: "check" as const, href: `/checks/${item.id}/`, title: item.title, summary: item.goal, system: item.system })),
    ...articles.map(item => ({ type: "article" as const, href: `/knowledge/${item.id}/`, title: item.title, summary: item.summary, keywords: item.tags.join(" ") })),
    ...cases.map(item => ({ type: "case" as const, href: `/cases/${item.id}/`, title: item.title, summary: item.story[0], keywords: item.story.join(" ") })),
    ...content.flatMap(({ base, items, type }) => items.filter(item => item.status !== "draft").map(item => (
      { type, href: `/${base}/${item.slug}/`, title: item.title, summary: item.summary, keywords: [item.titleEn, item.category, type === "symptom" && symptomKeywords(item.slug)].filter(Boolean).join(" ") }
    ))),
    { type: "article", href: jacS5Path, title: "Справочник JAC S5", summary: jacS5Summary, keywords: jacS5Aliases },
    ...jacS5Articles.map(guide => ({
      type: "article" as const, href: guide.path, title: guide.title, summary: guide.summary,
      keywords: `${jacS5Aliases} ${guide.keywords}`,
    })),
  ];
  return Response.json(rows);
}
