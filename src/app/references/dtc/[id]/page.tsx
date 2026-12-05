import { notFound } from "next/navigation";
import { ReferenceDetail } from "@/components/platform/library";
import { generalCodePath } from "@/data/general-codes";
import { dtcs } from "@/platform/seed";
import { pageMetadata } from "@/lib/seo";
export const dynamicParams = false;
export function generateStaticParams() { return dtcs.map(x => ({ id: x.id })); }
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = dtcs.find(entry => entry.id === id);
  return item ? pageMetadata({
    title: `${item.code} — ${item.title}`,
    description: item.summary,
    path: generalCodePath(item.id),
  }) : {};
}
export default async function Page({params}:{params:Promise<{id:string}>}) { const {id}=await params; if(!dtcs.some(x=>x.id===id)) notFound(); return <ReferenceDetail id={`dtc:${id}`}/>; }
