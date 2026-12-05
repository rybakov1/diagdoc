import { DiagnosticSearchPage, type MakeCodeSearchResult } from "@/components/platform/diagnostic-search";
import { diagnosticMakes, makeCodePath, makeCodes } from "@/data/make-codes";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({ title: "Поиск", description: "Поиск по каталогу DiagDoc.", path: "/search/", noindex: true });

const makeResults: MakeCodeSearchResult[] = makeCodes.map(item => {
  const { name, aliases } = diagnosticMakes[item.make];
  return {
    type: "brand",
    href: makeCodePath(item),
    code: item.code,
    relatedCodes: item.relatedCodes,
    title: item.title,
    summary: item.summary,
    system: item.system,
    keywords: item.vehicle,
    makeName: name,
    makeAliases: [name, ...aliases],
  };
});

export default function Page() { return <DiagnosticSearchPage makeResults={makeResults} />; }
