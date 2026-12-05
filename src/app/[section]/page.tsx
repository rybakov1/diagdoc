import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { notFound } from "next/navigation";
import { codes, symptoms, indicators, guides } from "@/data/content";
import { jacS5Guides } from "@/data/jac-s5";
import { CodesHub, SymptomsHub } from "@/components/platform/library";
import { DashboardMark } from "@/components/platform/dashboard-mark";
import { pageMetadata } from "@/lib/seo";

const sections = {
  codes: { title: "Коды OBD-II", description: "Коды OBD-II.", items: codes },
  symptoms: { title: "Проблемы", description: "Проблемы автомобиля.", items: symptoms },
  dashboard: { title: "Индикаторы панели", description: "Сигналы приборной панели.", items: indicators },
  guides: { title: "Инструкции", description: "Инструкции по диагностике.", items: guides },
} as const;

type Section = keyof typeof sections;

export function generateStaticParams() { return Object.keys(sections).map(section => ({ section })); }

export async function generateMetadata({ params }: { params: Promise<{section:string}> }) {
  const { section } = await params;
  const data = sections[section as Section];
  if (!data) return {};
  return pageMetadata({ title: data.title, description: data.description, path: `/${section}/` });
}

export default async function Category({ params }: { params: Promise<{section:string}> }) {
  const { section } = await params;
  if (section === "codes") return <CodesHub />;
  if (section === "symptoms") return <SymptomsHub />;
  const data = sections[section as Section];
  if (!data) notFound();
  const items = data.items.filter(item => item.status !== "draft");
  const dashboard = section === "dashboard";

  return (
    <div className="workspace">
      <nav className="work-breadcrumbs" aria-label="Хлебные крошки"><Link href="/">Главная</Link><span aria-hidden="true">/</span><span aria-current="page">{data.title}</span></nav>
      <header className="work-page-head">
        <div><h1 className="work-heading">{data.title}</h1>
          <p className="work-subtitle">{dashboard ? "Выберите знакомый значок. Точный вид и значение сверяйте с руководством автомобиля." : data.description}</p></div>
        {dashboard && <Link className="work-button-secondary" href={jacS5Guides.dashboard.path}>Индикаторы JAC S5</Link>}
      </header>
      <div className="work-grid">
        {items.map(item => (
          <Link className={`work-card${dashboard ? " dashboard-card" : ""}`} href={`/${section}/${item.slug}/`} key={item.slug}>
            {dashboard ? <DashboardMark slug={item.slug} /> : <span className="work-icon"><BookOpen size={22} aria-hidden="true" /></span>}
            <h2>{item.title}</h2>
            <p>{item.summary}</p>
            <span className="work-card-footer"><span>{item.category}</span><ArrowRight size={17} aria-hidden="true" /></span>
          </Link>
        ))}
      </div>
    </div>
  );
}
