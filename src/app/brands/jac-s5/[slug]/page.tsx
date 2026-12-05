import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ExternalLink } from "lucide-react";
import { DashboardMark } from "@/components/platform/dashboard-mark";
import { jacS5Articles, jacS5Guides, jacS5Manuals, jacS5Path } from "@/data/jac-s5";
import { articleJsonLd, breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(jacS5Guides).map(slug => ({ slug }));
}

function findGuide(slug: string) {
  return jacS5Articles.find(guide => guide.path === `${jacS5Path}${slug}/`);
}

export async function generateMetadata({ params }: Props) {
  const guide = findGuide((await params).slug);
  return guide ? pageMetadata({ title: guide.title, description: guide.summary, path: guide.path }) : {};
}

export default async function Page({ params }: Props) {
  const guide = findGuide((await params).slug);
  if (!guide) notFound();

  const crumbs = [
    { label: "Главная", href: "/" },
    { label: "Каталог марок", href: "/brands/" },
    { label: "JAC S5", href: jacS5Path },
    { label: guide.title, href: guide.path },
  ];

  return (
    <div className="workspace reference-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd(crumbs)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleJsonLd({ title: guide.title, description: guide.summary, path: guide.path, updatedAt: guide.updatedAt })) }} />
      <nav className="work-breadcrumbs" aria-label="Хлебные крошки">
        {crumbs.slice(0, -1).map(crumb => <span className="psa-crumb" key={crumb.href}><Link href={crumb.href}>{crumb.label}</Link><span aria-hidden="true">/</span></span>)}
        <span aria-current="page">{guide.title}</span>
      </nav>
      <header className="reference-head">
        <div>
          <h1 className="work-heading">{guide.title}</h1>
          <p className="work-subtitle">{guide.summary}</p>
        </div>
      </header>
      <div className="work-split reference-layout">
        <article>
          {guide.sections.map((section, index) => (
            <section className="work-panel work-block" id={`section-${index + 1}`} key={section.title}>
              <h2>{section.title}</h2>
              {section.symbol && <DashboardMark slug={section.symbol} />}
              <p>{section.text}</p>
            </section>
          ))}
          <section className="work-panel work-block">
            <h2>Источник</h2>
            <p>Руководство по эксплуатации JAC S5, русскоязычное издание, стр. {guide.pages}.</p>
            <div className="related-links"><a href={jacS5Manuals}>Руководства на сайте JAC<ExternalLink size={16} aria-hidden="true" /></a></div>
          </section>
        </article>
        <aside>
          <section className="work-panel work-block">
            <h2>В этом материале</h2>
            <div className="related-links">
              {guide.sections.map((section, index) => <a key={section.title} href={`#section-${index + 1}`}>{section.title}</a>)}
            </div>
          </section>
          <section className="work-panel work-block">
            <h2>Связанные материалы</h2>
            <div className="related-links">
              <Link href={jacS5Path}>Все материалы JAC S5<ArrowRight size={16} aria-hidden="true" /></Link>
              {guide.related && <Link href={guide.related.href}>{guide.related.label}<ArrowRight size={16} aria-hidden="true" /></Link>}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
