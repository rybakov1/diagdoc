import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";
import { generalCodes } from "@/data/general-codes";
import { diagnosticMakes, makeCodePath, makeCodes } from "@/data/make-codes";
import { psaCatalogPath, psaCodes } from "@/data/psa-codes";
import { diagnosticGroups, groupPath, groups, type DiagnosticGroup } from "@/lib/catalog-sections";
import { breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ group: DiagnosticGroup }> };

export const dynamicParams = false;
export function generateStaticParams() { return groups.map(group => ({ group })); }
export async function generateMetadata({ params }: Props) {
  const { group } = await params;
  const data = diagnosticGroups[group];
  return data ? pageMetadata({ path: groupPath(group), title: `${data.title} — ${data.system}`, description: data.description }) : {};
}

export default async function Page({ params }: Props) {
  const { group } = await params;
  const data = diagnosticGroups[group];
  if (!data) notFound();
  const codeGroup = group.toUpperCase();
  const path = groupPath(group);
  const crumbs = [{ label: "Главная", href: "/" }, { label: "Коды ошибок", href: "/codes/" }, { label: data.title, href: path }];
  const items = [
    ...generalCodes.filter(item => item.code.startsWith(codeGroup)),
    ...makeCodes.filter(item => item.code.startsWith(codeGroup)).map(item => ({ ...item, title: `${diagnosticMakes[item.make].name} · ${item.title}`, href: makeCodePath(item) })),
    ...psaCodes.filter(item => item.code.startsWith(codeGroup)).map(item => ({ code: item.code, title: `Peugeot и Citroën · ${item.subject}`, href: `${psaCatalogPath}${item.code.toLowerCase()}/`, summary: item.detail })),
  ].sort((a, b) => a.code.localeCompare(b.code));
  const featured = items.slice(0, 60);
  const remaining = Map.groupBy(items.slice(featured.length), item => item.code.slice(0, 3));
  const search = `/search/?${new URLSearchParams({ q: codeGroup, group: codeGroup })}`;
  return (
    <div className="workspace">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd(crumbs)) }} />
      <nav className="work-breadcrumbs" aria-label="Хлебные крошки">
        <Link href="/">Главная</Link><span aria-hidden="true">/</span><Link href="/codes/">Коды ошибок</Link><span aria-hidden="true">/</span><span aria-current="page">{data.title}</span>
      </nav>
      <header className="work-page-head"><div className="work-page-head-copy">
        <h1 className="work-heading">{data.title} — {data.system}</h1><p className="work-subtitle">{data.description}</p>
        </div><Link className="work-button-secondary" href={search}>Поиск по группе {codeGroup}</Link>
      </header>
      <div className="work-inline-list dtc-category-links" aria-label="Группы кодов">
        {groups.filter(item => item !== group).map(item => <Link href={groupPath(item)} key={item}>{diagnosticGroups[item].title}</Link>)}
        <Link href="/codes/sources/">Заводские таблицы</Link>
      </div>
      <ul className="diagnostic-results">
        {featured.map(item => (
          <li key={item.href}>
            <Link href={item.href} prefetch={false}>
              <span className="result-mark"><code className="code-badge">{item.code}</code></span>
              <span className="result-copy"><strong>{item.title}</strong><span>{item.summary}</span></span>
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      {remaining.size > 0 && <section aria-labelledby="remaining-codes">
        <h2 id="remaining-codes">Остальные материалы группы {codeGroup}</h2>
        {[...remaining].map(([prefix, entries]) => (
          <details className="work-panel work-block" key={prefix}>
            <summary><strong>{prefix} · {entries.length}</strong></summary>
            <div className="related-links">
              {entries.map(item => (
                <Link href={item.href} key={item.href} prefetch={false}>
                  <span><code>{item.code}</code> {item.title}</span><ArrowRight size={16} aria-hidden="true" />
                </Link>
              ))}
            </div>
          </details>
        ))}
      </section>}
    </div>
  );
}
