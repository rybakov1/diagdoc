import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";
import { diagnosticMakes, makeCodePath, makeCodesFor, makeCodesPath, type DiagnosticMake } from "@/data/make-codes";
import { vehicleGuides, vehiclePath } from "@/data/vehicle-guides";
import { breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ make: DiagnosticMake }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(diagnosticMakes).map(make => ({ make }));
}

export async function generateMetadata({ params }: Props) {
  const { make } = await params;
  const brand = diagnosticMakes[make];
  if (!brand) return {};
  const codes = makeCodesFor(make).map(item => item.code).join(", ");
  return pageMetadata({
    title: `Коды ошибок ${brand.name} — каталог и диагностика`,
    description: `Коды ошибок ${brand.name}: ${codes}. Где искать причину, какие модели указаны в бюллетенях производителя и как подтвердить неисправность.`,
    path: makeCodesPath(make),
  });
}

export default async function Page({ params }: Props) {
  const { make } = await params;
  const articles = makeCodesFor(make);
  if (articles.length === 0) notFound();
  const brand = diagnosticMakes[make];
  const vehicles = vehicleGuides.filter(vehicle => vehicle.make === make);
  const crumbs = [
    { label: "Главная", href: "/" },
    { label: "Каталог марок", href: "/brands/" },
    { label: brand.name, href: makeCodesPath(make) },
  ];

  return (
    <div className="workspace">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd(crumbs)) }} />
      <nav className="work-breadcrumbs" aria-label="Хлебные крошки">
        <Link href="/">Главная</Link><span aria-hidden="true">/</span>
        <Link href="/brands/">Каталог марок</Link><span aria-hidden="true">/</span>
        <span aria-current="page">{brand.name}</span>
      </nav>
      <header className="reference-head">
        <div>
          <h1 className="work-heading">Коды ошибок {brand.name}</h1>
          <p className="work-subtitle">Выберите код и проверьте, указаны ли в статье ваша модель, двигатель и год выпуска.</p>
        </div>
        <img className="make-code-logo" src={`/brands/${brand.logo}.svg`} width={48} height={36} alt="" />
      </header>
      <div className="work-grid">
        {articles.map(item => (
          <Link className="work-card" href={makeCodePath(item)} key={item.code}>
            <div className="work-card-header">
              <span className="make-code-badges">
                {[item.code, ...(item.relatedCodes ?? [])].map(code => <code className="code-badge" key={code}>{code}</code>)}
              </span>
              <ArrowRight size={17} aria-hidden="true" />
            </div>
            <h2>{item.title}</h2>
            <p>{item.vehicle}</p>
          </Link>
        ))}
      </div>
      {vehicles.length > 0 && <section className="work-section">
        <div className="work-section-head"><h2>Диагностика по моделям</h2></div>
        <div className="work-grid">{vehicles.map(vehicle => (
          <Link className="work-card" href={vehiclePath(vehicle)} key={vehicle.slug}>
            <h3>{brand.name} {vehicle.model}</h3><p>{vehicle.summary}</p>
          </Link>
        ))}</div>
      </section>}
    </div>
  );
}
