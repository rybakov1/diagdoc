import { Fragment } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, ExternalLink } from "lucide-react";
import { CopyCode } from "@/components/platform/copy-code";
import { DashboardMark, dashboardMarkSource } from "@/components/platform/dashboard-mark";
import { RelatedCodeAlgorithms } from "@/components/platform/library";
import { diagnosticAdvice, dtcRelatedLinks } from "@/data/dtc-page-details";
import { checks, dtcs as platformDtcs, symptoms } from "@/platform/seed";
import { referenceSymptomPath } from "@/lib/code-links";
import { breadcrumbJsonLd, articleJsonLd, jsonLd } from "@/lib/seo";
import { AdSlot } from "@/components/ad-slot";
import type { ContentItem } from "@/data/content";
import type { ContentSection } from "@/data/demo-content";

function SectionBody({ entry }: { entry: ContentSection }) {
  return <>
    {entry.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
    {entry.list && <ul>{entry.list.map(point => <li key={point}>{point}</li>)}</ul>}
    {entry.table && <div className="content-table" role="region" aria-label={entry.heading} tabIndex={0}>
      <table>
        <thead><tr>{entry.table.columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead>
        <tbody>{entry.table.rows.map(row => <tr key={row.join("|")}>{row.map((cell, index) => index === 0
          ? <th scope="row" key={index}>{cell}</th>
          : <td key={index}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>}
  </>;
}

export function ContentArticle({ item, section, label, path }: { item: ContentItem; section: string; label: string; path: string }) {
  const { slug } = item;
  const code = section === "codes" ? slug.toUpperCase() : undefined;
  const dashboard = section === "dashboard";
  const platformDtc = code ? platformDtcs.find(entry => entry.id === slug) : undefined;
  const referencePath = platformDtc ? `/references/dtc/${platformDtc.id}/` : undefined;
  const related = new Map(item.related.map(link => [link.href, link.label]));
  if (code) for (const link of dtcRelatedLinks(code, path)) {
    if (!related.has(link.href)) related.set(link.href, link.label);
  }
  if (referencePath && referencePath !== path) related.set(referencePath, `Маршруты и проверки для ${code}`);
  if (platformDtc && referencePath === path) {
    for (const check of checks) if (platformDtc.checkIds.includes(check.id)) related.set(`/checks/${check.id}/`, check.title);
    for (const symptom of symptoms) if (platformDtc.symptomIds.includes(symptom.id)) related.set(referenceSymptomPath(symptom.id), symptom.title);
  }
  const crumbs = [{ label: "Главная", href: "/" }, { label: label, href: `/${section}/` }, { label: item.title, href: path }];
  const sections = item.sections.map((entry, index) => ({ ...entry, anchor: `section-${index}` }));
  const steps = code ? sections.filter(entry =>
    /^(как провер|с чего нач|что провери|первые действия|как проводят диагностику|как подтвердить|как локализовать|как разделить причины|диагностика в сервисе)/i.test(entry.heading),
  ) : [];
  const bodySections = sections.filter(entry => !steps.includes(entry));
  const advice = code ? diagnosticAdvice[code] : undefined;
  const algorithmPath = advice?.algorithm;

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
          {!advice?.driving && "severity" in item && typeof item.severity === "string" && <p className="reference-applicability">{item.severity}</p>}
        </div>
        {dashboard && <DashboardMark slug={slug} />}
        {code && <CopyCode code={code} />}
      </header>

      <div className="work-split reference-layout">
        <article>
          {advice && <>
            <section id="causes" className="work-panel work-block">
              <h2>Основные причины неисправности</h2>
              <ul>{advice.causes.map(cause => <li key={cause}>{cause}</li>)}</ul>
            </section>
            <section id="driving" className="work-panel work-block">
              <h2>Можно ли продолжать движение</h2>
              <p>{advice.driving}</p>
            </section>
          </>}
          {steps.length > 0 && <section id="diagnostic-steps" className="work-panel work-block">
            <h2>Пошаговая диагностика</h2>
            <ol>{steps.map(step => <li id={step.anchor} key={step.anchor}>
              <h3>{step.heading}</h3>
              <SectionBody entry={step} />
            </li>)}</ol>
            {algorithmPath && <Link className="work-button-secondary" href={`${algorithmPath}#reading`}>Открыть алгоритм диагностики</Link>}
            {!algorithmPath && referencePath && referencePath !== path && <Link className="work-button-secondary" href={referencePath}>Открыть связанные проверки</Link>}
          </section>}
          {bodySections.map((entry, index) => <Fragment key={entry.anchor}>
            <section className="work-panel work-block" id={entry.anchor}>
              <h2>{entry.heading}</h2>
              {dashboard && slug === "oil-pressure" && entry.heading === "Что делать"
                ? <div className="safety-notice critical"><AlertTriangle size={20} aria-hidden="true" /><div>{entry.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div></div>
                : <SectionBody entry={entry} />}
            </section>
            {index === 0 && <AdSlot placement="content" />}
          </Fragment>)}
          {item.faq && item.faq.length > 0 && <section className="work-panel work-block content-faq" id="faq">
            <h2>Частые вопросы</h2>
            {item.faq.map(entry => <details key={entry.question}>
              <summary>{entry.question}</summary>
              <p>{entry.answer}</p>
            </details>)}
          </section>}
          {(item.sources.length > 0 || dashboard) && <section className="work-panel work-block">
            <h2>Источники</h2>
            {item.status === "needs_review" && <p>Порядок проверок и допуски сверяйте по сервисной документации вашего автомобиля.</p>}
            <div className="related-links">
              {item.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}<ExternalLink size={16} aria-hidden="true" /></a>)}
              {dashboard && <a href={dashboardMarkSource(slug)}>Образец пиктограммы<ExternalLink size={16} aria-hidden="true" /></a>}
            </div>
          </section>}
          {platformDtc && referencePath === path && <RelatedCodeAlgorithms id={platformDtc.id} />}
          <AdSlot placement="footer" />
        </article>
        <aside>
          {sections.length > 1 && <section className="work-panel work-block">
            <h2>В этом материале</h2>
            <div className="related-links">
              {advice && <><a href="#causes">Основные причины</a><a href="#driving">Можно ли продолжать движение</a></>}
              {steps.length > 0 && <a href="#diagnostic-steps">Пошаговая диагностика</a>}
              {bodySections.map(entry => <a key={entry.anchor} href={`#${entry.anchor}`}>{entry.heading}</a>)}
              {item.faq && item.faq.length > 0 && <a href="#faq">Частые вопросы</a>}
            </div>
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
