import { notFound } from "next/navigation";
import { ReferenceDetail } from "@/components/platform/library";
import { codes, symptoms, indicators, guides, type ContentItem } from "@/data/content";
import { components, pids } from "@/data/encyclopedia-content";
import { generalCodeAliases, generalCodePath } from "@/data/general-codes";
import { dtcRelatedLinks } from "@/data/dtc-page-details";
import { dtcDescription, pageMetadata } from "@/lib/seo";
import { ContentArticle } from "@/components/platform/content-article";

const collections: Record<string, {label: string; items: ContentItem[]}> = {
  codes: { label: "Коды ошибок", items: codes },
  symptoms: { label: "Симптомы", items: symptoms },
  dashboard: { label: "Значки на панели", items: indicators },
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
    description: dtcDescription(alias.code, alias.title, alias.summary),
    path: generalCodePath(alias.id),
  });
  const item = collections[section]?.items.find(entry => entry.slug === slug && entry.status !== "draft");
  if (!item) return {};
  return pageMetadata({
    title: section === "codes" ? `Ошибка ${slug.toUpperCase()} — ${item.title}` : item.title,
    description: section === "codes" ? dtcDescription(slug.toUpperCase(), item.title, item.summary) : item.summary,
    path: section === "codes" ? generalCodePath(slug) : `/${section}/${slug}/`,
  });
}

export default async function Article({ params }: Props) {
  const { section, slug } = await params;
  const alias = findCodeAlias(section, slug);
  if (alias) return <ReferenceDetail id={`dtc:${alias.id}`} codeLinks={dtcRelatedLinks(alias.code, generalCodePath(alias.id))} />;
  const group = collections[section];
  const item = group?.items.find(entry => entry.slug === slug && entry.status !== "draft");
  if (!item) notFound();
  const path = section === "codes" ? generalCodePath(slug) : `/${section}/${slug}/`;
  return <ContentArticle item={item} section={section} label={group.label} path={path} />;
}
