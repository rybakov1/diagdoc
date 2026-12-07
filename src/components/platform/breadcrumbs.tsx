import Link from "next/link";
import { breadcrumbJsonLd, jsonLd } from "@/lib/seo";

export function Breadcrumbs({ label, path, parent }: {
  label: string;
  path: string;
  parent?: { label: string; href: string };
}) {
  const ancestors = [{ label: "Главная", href: "/" }, ...(parent ? [parent] : [])];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd([...ancestors, { label, href: path }])) }} />
      <nav className="work-breadcrumbs" aria-label="Хлебные крошки">
        {ancestors.map(item => <span className="psa-crumb" key={item.href}><Link href={item.href}>{item.label}</Link><span aria-hidden="true">/</span></span>)}
        <span aria-current="page">{label}</span>
      </nav>
    </>
  );
}
