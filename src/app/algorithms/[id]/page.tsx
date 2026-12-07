import Link from "next/link";
import { notFound } from "next/navigation";
import { AlgorithmDetail } from "@/components/platform/library";
import { algorithms } from "@/platform/seed";
import { articleJsonLd, jsonLd, pageMetadata } from "@/lib/seo";

const sources: Record<string, { href: string; label: string }[]> = {
  "misfire-p0301": [
    { href: "/references/dtc/p0301/", label: "P0301 и таблица заводского монитора пропусков" },
    { href: "/checks/ignition/", label: "Что сохранить при проверке зажигания" },
  ],
  "no-start": [
    { href: "/checks/battery/", label: "Проверка аккумулятора в условиях запуска" },
    { href: "/components/crankshaft-position-sensor/", label: "Сигнал коленвала и справочные данные GM" },
  ],
  "automatic-transmission": [
    { href: "/checks/transmission-data/", label: "Параметры, которые стоит записать при жалобе на АКП" },
    { href: "/components/transmission-fluid-temperature-sensor/", label: "Контроль температуры трансмиссии и заводские примеры" },
  ],
  "can-no-communication": [
    { href: "/knowledge/can-basics/", label: "Питание, топология сети и диагностический доступ" },
    { href: "/codes/u0073/", label: "Таблица GM для монитора ошибок сети" },
  ],
};

export const dynamicParams = false;
export function generateStaticParams() { return algorithms.filter(a => a.status === "published").map(a => ({ id: a.id })); }
export async function generateMetadata({params}:{params:Promise<{id:string}>}) { const {id}=await params; const a=algorithms.find(x=>x.id===id&&x.status==="published"); return a ? pageMetadata({title:a.title,description:a.summary,path:`/algorithms/${a.id}/`}) : {}; }
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = algorithms.find(entry => entry.id === id && entry.status === "published");
  if (!item) notFound();
  const path = `/algorithms/${id}/`;
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleJsonLd({ type: "TechArticle", title: item.title, description: item.summary, path, updatedAt: item.updatedAt })) }} />
    <AlgorithmDetail id={id} />
    <div className="workspace"><section className="work-panel work-block">
      <h2>Источники и применимость</h2>
      <p>Маршрут помогает выбрать направление проверки по симптомам, кодам и измерениям. Для распиновки, норм и порядка работ используйте сервисную документацию автомобиля.</p>
      <ul>{sources[id]?.map(source => <li key={source.href}><Link className="work-text-link" href={source.href}>{source.label}</Link></li>)}</ul>
      <Link className="work-text-link" href="/about/">Как DiagDoc использует технические источники</Link>
    </section></div>
  </>;
}
