import { Overview } from "@/components/platform/library";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({ title: "DiagDoc — справочник автомобильной диагностики", description: "Коды Peugeot и Citroën, проблемы и расшифровки OBD-II.", path: "/" });
export default function Page(){ return <Overview/> }
