import Link from "next/link";
import { AlertTriangle, ArrowRight, ExternalLink } from "lucide-react";
import { CopyCode } from "@/components/platform/copy-code";
import { DashboardMark, dashboardMarkSource } from "@/components/platform/dashboard-mark";
import { RelatedCodeAlgorithms } from "@/components/platform/library";
import { checks, dtcs as platformDtcs, symptoms } from "@/platform/seed";
import { breadcrumbJsonLd, articleJsonLd, jsonLd } from "@/lib/seo";
import type { ContentItem } from "@/data/content";

export function ContentArticle({ item, section, label, path }: { item: ContentItem; section: string; label: string; path: string }) {
  const { slug } = item;
  const code = section === "codes" ? slug.toUpperCase() : undefined;
  const dashboard = section === "dashboard";
  const platformDtc = code ? platformDtcs.find(entry => entry.id === slug) : undefined;
  const referencePath = platformDtc ? `/references/dtc/${platformDtc.id}/` : undefined;
  const related = new Map(item.related.map(link => [link.href, link.label]));
  if (referencePath && referencePath !== path) related.set(referencePath, `Маршруты и проверки для ${code}`);
  if (platformDtc && referencePath === path) {
    for (const check of checks) if (platformDtc.checkIds.includes(check.id)) related.set(`/checks/${check.id}/`, check.title);
    for (const symptom of symptoms) if (platformDtc.symptomIds.includes(symptom.id)) related.set(`/references/symptom/${symptom.id}/`, symptom.title);
  }
  if (code === "P0420") related.set("/codes/peugeot-citroen/p0420/", "P0420 в каталоге Peugeot и Citroën");
  const crumbs = [{ label: "Главная", href: "/" }, { label: label, href: `/${section}/` }, { label: item.title, href: path }];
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
              {entry === start && referencePath && referencePath !== path && <Link className="work-button-secondary" href={referencePath}>Открыть связанные проверки</Link>}
            </section>
          ))}
          {(item.sources.length > 0 || dashboard) && <section className="work-panel work-block">
            <h2>Источники</h2>
            <div className="related-links">
              {item.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}<ExternalLink size={16} aria-hidden="true" /></a>)}
              {dashboard && <a href={dashboardMarkSource(slug)}>Образец пиктограммы<ExternalLink size={16} aria-hidden="true" /></a>}
            </div>
          </section>}
          {platformDtc && referencePath === path && <RelatedCodeAlgorithms id={platformDtc.id} />}
        </article>
        <aside>
          {orderedSections.length > 1 && <section className="work-panel work-block">
            <h2>В этом материале</h2>
            <div className="related-links">{orderedSections.map(entry => <a key={entry.anchor} href={`#${entry.anchor}`}>{entry === start ? "С чего начать" : entry.heading}</a>)}</div>
          </section>}
          {related.size > 0 && <section className="work-panel work-block">
            <h2>Связанные материалы</h2>
            <div className="related-links">
              {[...related].map(([href, label]) => <Link href={href} key={href}>{label}<ArrowRight size={16} aria-hidden="true" /></Link>)}
            </div>
          </section>}
        </aside>
      </div>
    </div>
  );
}
