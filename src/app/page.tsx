import { Overview } from "@/components/platform/library";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({
  title: "Расшифровка кодов ошибок OBD-II, симптомы и диагностика авто — DiagDoc",
  absoluteTitle: true,
  description: "Расшифровки кодов OBD-II, неисправности по симптомам, сигналы приборной панели и первые проверки. Поиск по коду, системе и марке автомобиля.",
  path: "/",
});
export default function Page(){ return <Overview/> }
