import { notFound } from "next/navigation";
import { ReferenceDetail } from "@/components/platform/library";
import { symptoms } from "@/platform/seed";
import { referenceSymptomPath } from "@/lib/code-links";
import { pageMetadata } from "@/lib/seo";
export const dynamicParams = false;
export function generateStaticParams() { return symptoms.map(x => ({ id: x.id })); }
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const symptom = symptoms.find(item => item.id === id);
  if (!symptom) return {};
  return pageMetadata({
    title: `${symptom.title} — связанные коды и проверки`,
    description: symptom.summary,
    path: referenceSymptomPath(symptom.id),
  });
}
export default async function Page({params}:{params:Promise<{id:string}>}) { const {id}=await params; if(!symptoms.some(x=>x.id===id)) notFound(); return <ReferenceDetail id={`symptom:${id}`}/>; }
