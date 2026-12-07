import { DiagnosticSearchPage } from "@/components/platform/diagnostic-search";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({ title: "Поиск", description: "Поиск по каталогу DiagDoc.", path: "/search/", noindex: true });

export default function Page() { return <DiagnosticSearchPage />; }
