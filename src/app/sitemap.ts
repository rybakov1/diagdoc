import type { MetadataRoute } from "next";
import { codes, symptoms, indicators, guides } from "../data/content";
import { psaCatalogPath, psaCodes } from "../data/psa-codes";
import { jacS5Articles, jacS5Path } from "../data/jac-s5";
import { makeCodePath, makeCodes, makeCodesPath } from "../data/make-codes";
import { absoluteUrl } from "../lib/seo";
import { algorithms as platformAlgorithms, checks as platformChecks, dtcs as platformDtcs, symptoms as platformSymptoms, articles as platformArticles, cases as platformCases } from "../platform/seed";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/brands/", jacS5Path, "/codes/", "/symptoms/", "/dashboard/", "/guides/", "/about/", "/privacy/", "/algorithms/", "/checks/", "/knowledge/", "/cases/"];
  const collections = [
    { base: "codes", items: codes },
    { base: "symptoms", items: symptoms },
    { base: "dashboard", items: indicators },
    { base: "guides", items: guides },
  ];

  return [
    ...pages.map((path) => ({ url: absoluteUrl(path) })),
    ...jacS5Articles.map(guide => ({ url: absoluteUrl(guide.path) })),
    ...Array.from(new Set(makeCodes.map(item => item.make)), make => ({ url: absoluteUrl(makeCodesPath(make)) })),
    ...makeCodes.map(item => ({ url: absoluteUrl(makeCodePath(item)) })),
    { url: absoluteUrl(psaCatalogPath) },
    ...psaCodes.map(item => ({ url: absoluteUrl(`${psaCatalogPath}${item.code.toLowerCase()}/`) })),
    ...platformAlgorithms.filter(item => item.status === "published").map(item => ({ url: absoluteUrl(`/algorithms/${item.id}/`), lastModified: item.updatedAt })),
    ...platformChecks.map(item => ({ url: absoluteUrl(`/checks/${item.id}/`) })),
    ...platformArticles.map(item => ({ url: absoluteUrl(`/knowledge/${item.id}/`) })),
    ...platformCases.map(item => ({ url: absoluteUrl(`/cases/${item.id}/`) })),
    ...platformDtcs.filter(item => !codes.some(code => code.slug === item.id && code.status !== "draft")).map(item => ({ url: absoluteUrl(`/references/dtc/${item.id}/`) })),
    ...platformSymptoms.map(item => ({ url: absoluteUrl(`/references/symptom/${item.id}/`) })),
    ...collections.flatMap(({ base, items }) =>
      items.filter((item) => item.status !== "draft").map((item) => ({
        url: absoluteUrl(`/${base}/${item.slug}/`),
        ...(item.updatedAt ? { lastModified: item.updatedAt } : {}),
      })),
    ),
  ];
}

export const dynamic = "force-static";
