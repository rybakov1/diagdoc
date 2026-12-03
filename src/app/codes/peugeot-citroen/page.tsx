import Link from "next/link";
import { Info } from "lucide-react";
import { PsaBrandLogos } from "@/components/platform/psa-brand-logos";
import { PsaCatalog } from "@/components/platform/psa-catalog";
import { psaCatalogPath, psaCodes, psaVehicleDocs } from "@/data/psa-codes";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Коды ошибок Peugeot и Citroën",
  description: "257 кодов Peugeot и Citroën.",
  path: psaCatalogPath,
});

export default function Page() {
  return (
    <div className="workspace psa-page">
      <nav className="work-breadcrumbs" aria-label="Хлебные крошки"><Link href="/">Главная</Link><span aria-hidden="true">/</span><Link href="/codes/">Коды ошибок</Link><span aria-hidden="true">/</span><span aria-current="page">Peugeot и Citroën</span></nav>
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
