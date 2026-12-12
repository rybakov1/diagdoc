import Link from "next/link";
import { AlertTriangle, ChevronRight, ClipboardCheck } from "lucide-react";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/ad-slot";
import { CopyCode } from "@/components/platform/copy-code";
import { ContentAdvice, ContentFaq, ContentSectionBody } from "@/components/platform/content-blocks";
import { PsaBrandLogos } from "@/components/platform/psa-brand-logos";
import { psaCatalogPath, psaCodes, psaNextStep, psaServiceBox, psaVehicleDocs } from "@/data/psa-codes";
import { psaPlans } from "@/data/psa-checks";
import { psaCodeGuides } from "@/data/psa-code-guides";
import { generalCodes } from "@/data/general-codes";
import { articleJsonLd, breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";

export const dynamicParams = false;
export function generateStaticParams() {
  return psaCodes.map(item => ({ id: item.code.toLowerCase() }));
}

interface Props { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const item = psaCodes.find(entry => entry.code.toLowerCase() === id);
  if (!item) return {};
  const guide = psaCodeGuides[item.code];
  return pageMetadata({
    title: `Ошибка ${item.code} Peugeot и Citroën — что проверить`,
    description: guide?.summary ?? `${item.code}: ${item.subject}. Что проверить по расшифровке Peugeot/Citroën и как уточнить применимость для своего автомобиля.`,
    path: `${psaCatalogPath}${id}/`,
  });
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const item = psaCodes.find(entry => entry.code.toLowerCase() === id);
  if (!item) notFound();
  const guide = psaCodeGuides[item.code];
  const path = `${psaCatalogPath}${id}/`;
  const plan = psaPlans[item.family];
  const general = generalCodes.find(entry => entry.code === item.code);
  const caution = "caution" in plan ? plan.caution : undefined;
  const related = psaCodes.filter(entry => entry.family === item.family && entry.code !== item.code)
    .sort((a, b) => Math.abs(parseInt(a.code.slice(1), 16) - parseInt(id.slice(1), 16)) -
      Math.abs(parseInt(b.code.slice(1), 16) - parseInt(id.slice(1), 16))).slice(0, 4);
  const crumbs = [
    { label: "Главная", href: "/" },
    { label: "Коды ошибок", href: "/codes/" },
    { label: "Peugeot и Citroën", href: psaCatalogPath },
    { label: item.code, href: path },
  ];

  return (
    <div className="workspace psa-page reference-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd(crumbs)) }} />
      {guide && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleJsonLd({
        title: `${item.code} Peugeot и Citroën — ${guide.title}`, description: guide.summary, path, updatedAt: guide.updatedAt,
      })) }} />}
      <nav aria-label="Хлебные крошки" className="work-breadcrumbs">
        {crumbs.slice(0, -1).map(crumb => <span key={crumb.href} className="psa-crumb"><Link href={crumb.href}>{crumb.label}</Link><span aria-hidden="true">/</span></span>)}
        <code aria-current="page">{item.code}</code>
      </nav>
      <header className="reference-head">
        <div>
          <div className="reference-label"><PsaBrandLogos size={25} /> Peugeot и Citroën · {item.system}</div>
          <h1 className="work-heading"><code>{item.code}</code>{" "}{guide?.title ?? item.subject}</h1>
          <p className="work-subtitle">{guide?.summary ?? item.detail}</p>
          <p className="reference-applicability">Расшифровка из каталога Peugeot и Citroën. Сверьте полный текст ошибки, блок управления и <a href={psaVehicleDocs}>применимость по VIN</a>.</p>
          {general && <Link className="work-text-link" href={general.href}>Общая расшифровка {item.code}</Link>}
        </div>
        <CopyCode code={item.code} />
      </header>
      <div className="work-split reference-layout">
        <article>
          {guide ? <>
            <section className="work-panel work-block psa-section"><h2>Для каких автомобилей</h2><p>{guide.applicability}</p></section>
            <ContentAdvice advice={guide.advice} />
            <section className="work-panel work-block psa-section">
              <h2>Пошаговая диагностика</h2>
              <ol className="psa-steps">{guide.checks.map(check => <li key={check}>{check}</li>)}</ol>
            </section>
            {guide.sections.map(entry => <section key={entry.heading} className="work-panel work-block psa-section">
              <h2>{entry.heading}</h2><ContentSectionBody entry={entry} />
            </section>)}
            <ContentFaq entries={guide.faq} />
          </> : <section className="work-panel work-block psa-section">
            <h2>С чего начать</h2>
            {caution && <div className="safety-notice"><AlertTriangle size={20} aria-hidden="true" /><span><strong>Безопасность. </strong>{caution}</span></div>}
            <ol className="psa-steps">
              <li><strong>Сохраните данные.</strong> Запишите блок, полный текст, подкод, статус и стоп-кадр до очистки памяти. Сверьте расшифровку со своим ЭБУ.</li>
              <li><strong>Проверьте указанное отклонение.</strong> {psaNextStep(item)}</li>
              <li><strong>Сопоставьте параметры.</strong> {plan.checks[0]}</li>
              <li><strong>Локализуйте причину.</strong> {plan.checks[1]}</li>
            </ol>
          </section>}
          <AdSlot placement="content" />
        </article>
        <aside>
          <section className="work-panel work-block psa-section">
            <h2>Источники</h2>
            <p>{guide ? `Исходная расшифровка из подборки Peugeot/Citroën, стр. ${item.page}.` : `Расшифровка из подборки Peugeot/Citroën, стр. ${item.page}. Шаги — редакционная подсказка для первичной проверки. Точки измерения и допуски уточняйте по документации автомобиля.`}</p>
            {guide && <div className="related-links">{guide.sources.map(source => <a key={source.url} href={source.url}>{source.title}</a>)}</div>}
            <Link className="work-text-link" href={psaServiceBox}>Таблицы кодов в Service Box</Link>
          </section>
          {related.length > 0 && <section className="work-panel work-block psa-section">
            <h2>Коды той же системы</h2>
            <div className="related-links">{related.map(entry => <Link key={entry.code} href={`${psaCatalogPath}${entry.code.toLowerCase()}/`}><span><code>{entry.code}</code> · {entry.subject}</span><ChevronRight size={17} aria-hidden="true" /></Link>)}</div>
          </section>}
          <Link className="work-button-secondary" href={psaCatalogPath}><ClipboardCheck size={17} aria-hidden="true" /> Все коды Peugeot и Citroën</Link>
        </aside>
      </div>
    </div>
  );
}
