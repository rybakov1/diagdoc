import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import { CopyCode } from "@/components/platform/copy-code";
import { generalCodes } from "@/data/general-codes";
import { diagnosticMakes, makeCodePath, makeCodes, makeCodesFor, makeCodesPath } from "@/data/make-codes";
import { vehicleGuides, vehiclePath } from "@/data/vehicle-guides";
import { articleJsonLd, breadcrumbJsonLd, dtcDescription, jsonLd, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ make: string; code: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return makeCodes.map(item => ({ make: item.make, code: item.code.toLowerCase() }));
}

function findCode({ make, code }: Awaited<Props["params"]>) {
  return makeCodesFor(make).find(item => item.code.toLowerCase() === code);
}

export async function generateMetadata({ params }: Props) {
  const item = findCode(await params);
  if (!item) return {};
  const { name } = diagnosticMakes[item.make];
  return pageMetadata({
    title: `${item.code} ${name} — ${item.title}`,
    description: dtcDescription(item.code, `${name} — ${item.title}`, item.summary),
    path: makeCodePath(item),
  });
}

export default async function Page({ params }: Props) {
  const item = findCode(await params);
  if (!item) notFound();
  const { name } = diagnosticMakes[item.make];
  const title = `${item.code} ${name} — ${item.title}`;
  const path = makeCodePath(item);
  const general = generalCodes.find(entry => entry.code === item.code);
  const vehicles = vehicleGuides.filter(vehicle => vehicle.make === item.make && vehicle.codeNotes.some(({ code }) => code === item.code));
  const crumbs = [
    { label: "Главная", href: "/" },
    { label: "Каталог марок", href: "/brands/" },
    { label: name, href: makeCodesPath(item.make) },
    { label: item.code, href: path },
  ];

  return (
    <div className="workspace reference-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd(crumbs)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleJsonLd({ title, description: item.summary, path, updatedAt: item.updatedAt })) }} />
      <nav className="work-breadcrumbs" aria-label="Хлебные крошки">
        {crumbs.slice(0, -1).map(crumb => <span className="psa-crumb" key={crumb.href}><Link href={crumb.href}>{crumb.label}</Link><span aria-hidden="true">/</span></span>)}
        <span aria-current="page">{item.code}</span>
      </nav>
      <header className="reference-head">
        <div>
          <div className="reference-label">{name} · {item.system}</div>
          <h1 className="work-heading"><code>{item.code}{item.relatedCodes?.map(code => ` / ${code}`)}</code> {item.title}</h1>
          <p className="work-subtitle">{item.summary}</p>
        </div>
        <CopyCode code={item.code} />
      </header>
      <div className="work-split reference-layout">
        <article>
          <section className="work-panel work-block" id="applicability">
            <h2>Для каких автомобилей</h2>
            <p>{item.applicability}</p>
          </section>
          <section className="work-panel work-block" id="symptoms">
            <h2>Симптомы и сопутствующие коды</h2>
            <ul>{item.symptoms.map(symptom => <li key={symptom}>{symptom}</li>)}</ul>
          </section>
          <section className="work-panel work-block" id="checks">
            <h2>Что проверять и в каком порядке</h2>
            <ol>{item.checks.map(check => <li key={check}>{check}</li>)}</ol>
          </section>
          <section className="work-panel work-block" id="decision">
            <h2>Как подтвердить причину</h2>
            <p>{item.decision}</p>
          </section>
          <section className="work-panel work-block" id="sources">
            <h2>Документы производителя</h2>
            <div className="related-links">
              {item.sources.map(source => <a key={source.url} href={source.url}>{source.title}<ExternalLink size={16} aria-hidden="true" /></a>)}
            </div>
          </section>
        </article>
        <aside>
          <section className="work-panel work-block">
            <h2>В этом материале</h2>
            <div className="related-links">
              <a href="#applicability">Модели и двигатели</a>
              <a href="#symptoms">Симптомы</a>
              <a href="#checks">Порядок проверок</a>
              <a href="#decision">Подтверждение причины</a>
              <a href="#sources">Документы производителя</a>
            </div>
          </section>
          <section className="work-panel work-block">
            <h2>Связанные материалы</h2>
            <div className="related-links">
              <Link href={makeCodesPath(item.make)}>Все коды {name}<ArrowRight size={16} aria-hidden="true" /></Link>
              {vehicles.map(vehicle => <Link href={vehiclePath(vehicle)} key={vehicle.slug}>Диагностика {name} {vehicle.model}<ArrowRight size={16} aria-hidden="true" /></Link>)}
              {general && <Link href={general.href}>Общая расшифровка {item.code}<ArrowRight size={16} aria-hidden="true" /></Link>}
              <Link href="/guides/read-codes/">Как сохранить коды и стоп-кадр<ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
