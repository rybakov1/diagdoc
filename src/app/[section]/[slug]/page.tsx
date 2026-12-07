import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowRight, ExternalLink } from "lucide-react";
import { CopyCode } from "@/components/platform/copy-code";
import { DashboardMark, dashboardMarkSource } from "@/components/platform/dashboard-mark";
import { ReferenceDetail } from "@/components/platform/library";
import { codes, symptoms, indicators, guides, type ContentItem } from "@/data/content";
import { components, pids } from "@/data/encyclopedia-content";
import { generalCodeAliases, generalCodePath } from "@/data/general-codes";
import { dtcs as platformDtcs } from "@/platform/seed";
import { pageMetadata, breadcrumbJsonLd, articleJsonLd, jsonLd } from "@/lib/seo";

const collections: Record<string, {label: string; items: ContentItem[]}> = {
  codes: { label: "Коды ошибок", items: codes },
  symptoms: { label: "Симптомы", items: symptoms },
  dashboard: { label: "Индикаторы", items: indicators },
  guides: { label: "Инструкции", items: guides },
  components: { label: "Компоненты", items: components },
  pids: { label: "Параметры OBD-II", items: pids },
};

type Props = { params: Promise<{section: string; slug: string}> };

export function generateStaticParams() {
  return [
    ...Object.entries(collections).flatMap(([section, collection]) => collection.items.filter(item => item.status !== "draft").map(item => ({ section, slug: item.slug }))),
    ...generalCodeAliases.map(item => ({ section: "codes", slug: item.id })),
  ];
}

function findCodeAlias(section: string, slug: string) {
  return section === "codes" ? generalCodeAliases.find(item => item.id === slug) : undefined;
}

export async function generateMetadata({ params }: Props) {
  const { section, slug } = await params;
  const alias = findCodeAlias(section, slug);
  if (alias) return pageMetadata({
    title: `${alias.code} — ${alias.title}`,
    description: alias.summary,
    path: generalCodePath(alias.id),
  });
  const item = collections[section]?.items.find(entry => entry.slug === slug && entry.status !== "draft");
  if (!item) return {};
  return pageMetadata({
    title: section === "codes" ? `Ошибка ${slug.toUpperCase()} — ${item.title}` : item.title,
    description: item.summary, path: `/${section}/${slug}/`,
  });
}

export default async function Article({ params }: Props) {
  const { section, slug } = await params;
  const alias = findCodeAlias(section, slug);
  if (alias) return <ReferenceDetail id={`dtc:${alias.id}`} />;
  const group = collections[section];
  const item = group?.items.find(entry => entry.slug === slug && entry.status !== "draft");
  if (!item) notFound();
  const code = section === "codes" ? slug.toUpperCase() : undefined;
  const dashboard = section === "dashboard";
  const platformDtc = code ? platformDtcs.find(entry => entry.id === slug) : undefined;
  const path = `/${section}/${slug}/`;
  const crumbs = [{ label: "Главная", href: "/" }, { label: group.label, href: `/${section}/` }, { label: item.title, href: path }];
  const sections = item.sections.map((entry, index) => ({ ...entry, anchor: `section-${index}` }));
  const start = code ? sections.find(entry => /как провер|с чего нач|что провери|первые действия|как проводят диагностику/i.test(entry.heading)) : undefined;
  const orderedSections = start ? [start, ...sections.filter(entry => entry !== start)] : sections;

  return (
    <div className="workspace reference-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd(crumbs)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleJsonLd({ title: item.title, description: item.summary, path, updatedAt: item.updatedAt })) }} />
      <nav className="work-breadcrumbs" aria-label="Хлебные крошки">
        {crumbs.slice(0, -1).map(crumb => <span className="psa-crumb" key={crumb.href}><Link href={crumb.href}>{crumb.label}</Link><span aria-hidden="true">/</span></span>)}
        <span aria-current="page">{code || item.title}</span>
      </nav>
      <header className="reference-head">
        <div>
          <div className="reference-label">{item.category}</div>
          <h1 className="work-heading">{code && <><code>{code}</code>{" "}</>}{item.title}</h1>
          <p className="work-subtitle">{item.summary}</p>
          {item.titleEn && <p className="reference-applicability" lang="en">{item.titleEn}</p>}
          {"severity" in item && typeof item.severity === "string" && <p className="reference-applicability">{item.severity}</p>}
        </div>
        {dashboard && <DashboardMark slug={slug} />}
        {code && <CopyCode code={code} />}
      </header>

      <div className="work-split reference-layout">
        <article>
          {item.status === "needs_review" && <p className="demo-notice">Материал ожидает проверки. Сверяйте значения и действия с руководством конкретного автомобиля.</p>}
          {orderedSections.map(entry => (
            <section className="work-panel work-block" id={entry.anchor} key={entry.anchor}>
              <h2>{entry === start ? "С чего начать" : entry.heading}</h2>
              {dashboard && slug === "oil-pressure" && entry.heading === "Что делать"
                ? <div className="safety-notice critical"><AlertTriangle size={20} aria-hidden="true" /><div>{entry.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div></div>
                : entry.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
              {entry === start && platformDtc && <Link className="work-button-secondary" href={`/references/dtc/${platformDtc.id}/`}>Открыть связанные проверки</Link>}
            </section>
          ))}
          {(item.sources.length > 0 || dashboard) && <section className="work-panel work-block">
            <h2>Источники</h2>
            <div className="related-links">
              {item.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}<ExternalLink size={16} aria-hidden="true" /></a>)}
              {dashboard && <a href={dashboardMarkSource(slug)}>Образец пиктограммы<ExternalLink size={16} aria-hidden="true" /></a>}
            </div>
          </section>}
        </article>
        <aside>
          {orderedSections.length > 1 && <section className="work-panel work-block">
            <h2>В этом материале</h2>
            <div className="related-links">{orderedSections.map(entry => <a key={entry.anchor} href={`#${entry.anchor}`}>{entry === start ? "С чего начать" : entry.heading}</a>)}</div>
          </section>}
          {(item.related.length > 0 || platformDtc || (code && slug === "p0420")) && <section className="work-panel work-block">
            <h2>Связанные материалы</h2>
            <div className="related-links">
              {platformDtc && <Link href={`/references/dtc/${platformDtc.id}/`}>Маршруты и проверки для {platformDtc.code}<ArrowRight size={16} aria-hidden="true" /></Link>}
              {code && slug === "p0420" && <Link href="/codes/peugeot-citroen/p0420/">P0420 в каталоге Peugeot и Citroën</Link>}
              {item.related.map(link => <Link href={link.href} key={link.href}>{link.label}<ArrowRight size={16} aria-hidden="true" /></Link>)}
            </div>
          </section>}
        </aside>
      </div>
    </div>
  );
}
