import type { MetadataRoute } from "next";
import { codes, symptoms, indicators, guides } from "../data/content";
import { psaCatalogPath, psaCodes } from "../data/psa-codes";
import { psaCodeGuides } from "../data/psa-code-guides";
import { jacS5Articles, jacS5Path, jacS5UpdatedAt } from "../data/jac-s5";
import { generalCodeAliases, generalCodePath } from "../data/general-codes";
import { makeCodePath, makeCodes, makeCodesPath } from "../data/make-codes";
import { components, pids } from "../data/encyclopedia-content";
import { groupPath, groups } from "../lib/catalog-sections";
import { vehicleGuides, vehiclePath } from "../data/vehicle-guides";
import { absoluteUrl } from "../lib/seo";
import { referenceSymptomPath } from "../lib/code-links";
import { algorithms as platformAlgorithms, checks as platformChecks, symptoms as platformSymptoms, articles as platformArticles, cases as platformCases } from "../platform/seed";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/brands/", "/codes/", "/symptoms/", "/dashboard/", "/guides/", "/about/", "/algorithms/", "/checks/", "/knowledge/", "/cases/", "/components/", "/pids/", ...groups.map(groupPath)];
  const collections = [
    { base: "codes", items: codes },
    { base: "symptoms", items: symptoms },
    { base: "dashboard", items: indicators },
    { base: "guides", items: guides },
    { base: "components", items: components },
    { base: "pids", items: pids },
  ];

  return [
    ...pages.map((path) => ({ url: absoluteUrl(path) })),
    { url: absoluteUrl(jacS5Path), lastModified: jacS5UpdatedAt },
    ...jacS5Articles.map(guide => ({ url: absoluteUrl(guide.path), lastModified: guide.updatedAt })),
    ...Array.from(new Set(makeCodes.map(item => item.make)), make => ({ url: absoluteUrl(makeCodesPath(make)) })),
    ...makeCodes.map(item => ({ url: absoluteUrl(makeCodePath(item)), ...(item.updatedAt ? { lastModified: item.updatedAt } : {}) })),
    ...vehicleGuides.map(vehicle => ({ url: absoluteUrl(vehiclePath(vehicle)), lastModified: vehicle.updatedAt })),
    { url: absoluteUrl(psaCatalogPath) },
    ...psaCodes.map(item => ({
      url: absoluteUrl(`${psaCatalogPath}${item.code.toLowerCase()}/`),
      lastModified: psaCodeGuides[item.code]?.updatedAt,
    })),
    ...platformAlgorithms.filter(item => item.status === "published").map(item => ({ url: absoluteUrl(`/algorithms/${item.id}/`), lastModified: item.updatedAt })),
    ...platformChecks.map(item => ({ url: absoluteUrl(`/checks/${item.id}/`) })),
    ...platformArticles.map(item => ({ url: absoluteUrl(`/knowledge/${item.id}/`) })),
    ...platformCases.map(item => ({ url: absoluteUrl(`/cases/${item.id}/`) })),
    ...generalCodeAliases.map(item => ({ url: absoluteUrl(generalCodePath(item.id)) })),
    ...platformSymptoms.map(item => referenceSymptomPath(item.id)).filter(path => path.startsWith("/references/"))
      .map(path => ({ url: absoluteUrl(path) })),
    ...collections.flatMap(({ base, items }) =>
      items.filter((item) => item.status !== "draft").map((item) => ({
        url: absoluteUrl(base === "codes" ? generalCodePath(item.slug) : `/${base}/${item.slug}/`),
        ...(item.updatedAt ? { lastModified: item.updatedAt } : {}),
      })),
    ),
  ];
}

export const dynamic = "force-static";
