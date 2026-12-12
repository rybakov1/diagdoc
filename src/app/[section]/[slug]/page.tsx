import { notFound } from "next/navigation";
import { symptoms, indicators, guides, type ContentItem } from "@/data/content";
import { components, pids } from "@/data/encyclopedia-content";
import { pageMetadata } from "@/lib/seo";
import { ContentArticle } from "@/components/platform/content-article";

const collections: Record<string, {label: string; items: ContentItem[]}> = {
  symptoms: { label: "Симптомы", items: symptoms },
  dashboard: { label: "Значки на панели", items: indicators },
  guides: { label: "Инструкции", items: guides },
  components: { label: "Компоненты", items: components },
  pids: { label: "Параметры OBD-II", items: pids },
};

type Props = { params: Promise<{section: string; slug: string}> };

export function generateStaticParams() {
  return Object.entries(collections).flatMap(([section, collection]) =>
    collection.items.filter(item => item.status !== "draft").map(item => ({ section, slug: item.slug })));
}

export async function generateMetadata({ params }: Props) {
  const { section, slug } = await params;
  const item = collections[section]?.items.find(entry => entry.slug === slug && entry.status !== "draft");
  if (!item) return {};
  return pageMetadata({
    title: item.title,
    description: item.summary,
    path: `/${section}/${slug}/`,
  });
}

export default async function Article({ params }: Props) {
  const { section, slug } = await params;
  const group = collections[section];
  const item = group?.items.find(entry => entry.slug === slug && entry.status !== "draft");
  if (!item) notFound();
  const path = `/${section}/${slug}/`;
  return <ContentArticle item={item} section={section} label={group.label} path={path} />;
}
