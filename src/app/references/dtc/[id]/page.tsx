import { notFound } from "next/navigation";
import { ContentArticle } from "@/components/platform/content-article";
import { ReferenceDetail } from "@/components/platform/library";
import { codes } from "@/data/content";
import { generalCodePath } from "@/data/general-codes";
import { dtcs } from "@/platform/seed";
import { pageMetadata } from "@/lib/seo";
export const dynamicParams = false;
export function generateStaticParams() { return dtcs.map(x => ({ id: x.id })); }

function findReferenceArticle(id: string) {
  const path = generalCodePath(id);
  if (!path.startsWith("/references/dtc/")) return;
  return codes.find(item => item.slug === id && item.status !== "draft");
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = dtcs.find(entry => entry.id === id);
  const article = findReferenceArticle(id);
  if (article) return pageMetadata({
    title: `Ошибка ${article.code} — ${article.title}`,
    description: article.summary,
    path: generalCodePath(id),
  });
  return item ? pageMetadata({
    title: `${item.code} — ${item.title}`,
    description: item.summary,
    path: generalCodePath(item.id),
  }) : {};
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!dtcs.some(item => item.id === id)) notFound();
  const article = findReferenceArticle(id);
  if (article) return <ContentArticle item={article} section="codes" label="Коды ошибок" path={generalCodePath(id)} />;
  return <ReferenceDetail id={`dtc:${id}`} />;
}
