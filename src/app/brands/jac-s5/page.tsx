import Link from "next/link";
import { ArrowRight, CarFront, Fingerprint, Gauge, Zap } from "lucide-react";
import { jacS5Guides, jacS5Manuals, jacS5Path, jacS5Summary } from "@/data/jac-s5";
import { breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "JAC S5 — справочник владельца",
  description: jacS5Summary,
  path: jacS5Path,
});

const guides = [
  { guide: jacS5Guides["no-start"], icon: CarFront },
  { guide: jacS5Guides.dashboard, icon: Gauge },
  { guide: jacS5Guides.fuses, icon: Zap },
  { guide: jacS5Guides.vin, icon: Fingerprint },
];

export default function Page() {
  const crumbs = [
    { label: "Главная", href: "/" },
    { label: "Каталог марок", href: "/brands/" },
    { label: "JAC S5", href: jacS5Path },
  ];

  return (
    <div className="workspace">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd(crumbs)) }} />
      <nav className="work-breadcrumbs" aria-label="Хлебные крошки">
        <Link href="/">Главная</Link><span aria-hidden="true">/</span>
        <Link href="/brands/">Каталог марок</Link><span aria-hidden="true">/</span>
        <span aria-current="page">JAC S5</span>
      </nav>
      <header className="reference-head">
        <div>
          <h1 className="work-heading">Справочник JAC S5</h1>
          <p className="work-subtitle">{jacS5Summary}</p>
        </div>
      </header>
      <div className="work-grid">
        {guides.map(({ guide, icon: Icon }) => (
          <Link className="work-card" href={guide.path} key={guide.path}>
            <span className="work-icon"><Icon size={22} aria-hidden="true" /></span>
            <h2>{guide.title}</h2>
            <p>{guide.summary}</p>
            <span className="work-card-footer"><span>Читать</span><ArrowRight size={17} aria-hidden="true" /></span>
          </Link>
        ))}
      </div>
      <p className="reference-applicability">В материалах указаны страницы русскоязычного руководства JAC S5. Оборудование зависит от комплектации. <a href={jacS5Manuals}>Руководства на сайте JAC</a></p>
    </div>
  );
}
