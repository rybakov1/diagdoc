import { Info } from "lucide-react";
import { Breadcrumbs } from "@/components/platform/breadcrumbs";
import { PsaBrandLogos } from "@/components/platform/psa-brand-logos";
import { PsaCatalog } from "@/components/platform/psa-catalog";
import { psaCatalogPath, psaCodes, psaVehicleDocs } from "@/data/psa-codes";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Коды ошибок Peugeot и Citroën",
  description: `Справочник кодов Peugeot и Citroën. ${psaCodes.length} расшифровок, поиск по системе и первые проверки с учётом блока управления и VIN.`,
  path: psaCatalogPath,
});

export default function Page() {
  return (
    <div className="workspace psa-page">
      <Breadcrumbs label="Peugeot и Citroën" path={psaCatalogPath} parent={{ label: "Коды ошибок", href: "/codes/" }} />
      <header className="psa-hero">
        <div>
          <h1 className="work-heading">Коды Peugeot и Citroën</h1>
          <p className="work-subtitle">Введите код или выберите систему автомобиля.</p>
        </div>
        <PsaBrandLogos className="psa-hero-mark" size={48} />
      </header>
      <div className="work-demo psa-note">
        <Info aria-hidden="true" size={19} />
        <span>Текст зависит от двигателя и блока. Сверьте <a href={psaVehicleDocs}>по VIN в Service Box</a>.</span>
      </div>
      <PsaCatalog items={psaCodes} />
    </div>
  );
}
