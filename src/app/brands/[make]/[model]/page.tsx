import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import { diagnosticMakes, makeCodePath, makeCodesPath } from "@/data/make-codes";
import { vehicleCases, vehicleGuides, vehiclePath } from "@/data/vehicle-guides";
import { breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ make: string; model: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return vehicleGuides.map(vehicle => ({ make: vehicle.make, model: vehicle.slug })); }

function findVehicle({ make, model }: Awaited<Props["params"]>) {
  return vehicleGuides.find(vehicle => vehicle.make === make && vehicle.slug === model);
}

export async function generateMetadata({ params }: Props) {
  const vehicle = findVehicle(await params);
  return vehicle ? pageMetadata({
    path: vehiclePath(vehicle), title: `Коды ошибок ${diagnosticMakes[vehicle.make].name} ${vehicle.model}`, description: vehicle.summary,
  }) : {};
}

export default async function Page({ params }: Props) {
  const vehicle = findVehicle(await params);
  if (!vehicle) notFound();
  const { name, logo } = diagnosticMakes[vehicle.make];
  const fullName = `${name} ${vehicle.model}`;
  const cases = vehicleCases(vehicle);
  const crumbs = [
    { label: "Главная", href: "/" }, { label: "Каталог марок", href: "/brands/" },
    { label: name, href: makeCodesPath(vehicle.make) }, { label: fullName, href: vehiclePath(vehicle) },
  ];
  return (
    <div className="workspace reference-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd(crumbs)) }} />
      <nav className="work-breadcrumbs" aria-label="Хлебные крошки">
        {crumbs.slice(0, -1).map(crumb => <span className="psa-crumb" key={crumb.href}><Link href={crumb.href}>{crumb.label}</Link><span aria-hidden="true">/</span></span>)}
        <span aria-current="page">{fullName}</span>
      </nav>
      <header className="reference-head">
        <div><h1 className="work-heading">Диагностика {fullName}</h1><p className="work-subtitle">{vehicle.summary}</p></div>
        <img className="make-code-logo" src={`/brands/${logo}.svg`} width={48} height={36} alt="" />
      </header>
      {cases.map(({ item, note }) => (
        <section className="work-panel work-block" key={item.code}>
          <h2><code>{item.code}</code> · {item.title}</h2>
          <p>{note}</p>
          <div className="related-links">
            <Link href={makeCodePath(item)}>Порядок проверок по {item.code}<ArrowRight size={16} aria-hidden="true" /></Link>
            {item.sources.map(source => <a href={source.url} key={source.url}>{source.title}<ExternalLink size={16} aria-hidden="true" /></a>)}
          </div>
        </section>
      ))}
    </div>
  );
}
