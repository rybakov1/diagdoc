import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { notFound } from "next/navigation";
import { codes, symptoms, indicators, guides } from "@/data/content";
import { jacS5Guides } from "@/data/jac-s5";
import { components, pids } from "@/data/encyclopedia-content";
import { generalCodes } from "@/data/general-codes";
import { CodesHub, SymptomsHub } from "@/components/platform/library";
import { DashboardMark } from "@/components/platform/dashboard-mark";
import { breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";

const sections = {
  codes: { title: "Коды ошибок OBD-II", description: "Расшифровки общих и марочных кодов ошибок. Каталоги P, B, C и U, связанные симптомы, параметры сканера и первые проверки.", items: codes },
  symptoms: { title: "Неисправности автомобиля по симптомам", description: "Диагностика по симптомам. Что проверить, если двигатель не запускается, глохнет, перегревается или автомобиль теряет тягу.", items: symptoms },
  dashboard: { title: "Значки на панели приборов", description: "Что означают значки и лампочки на панели приборов: давление масла, ABS, перегрев, зарядка, Check Engine. Цвет сигнала и первые действия.", items: indicators },
  guides: { title: "Инструкции по автомобильной диагностике", description: "Как считать код, сохранить стоп-кадр, проверить готовность мониторов OBD-II и разобраться в топливных коррекциях.", items: guides },
  components: { title: "Компоненты автомобиля", description: "Назначение и диагностика датчиков, узлов двигателя и систем автомобиля.", items: components },
  pids: { title: "Параметры OBD-II", description: "Справочник PID для чтения текущих данных сканера.", items: pids },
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
  if (section === "codes") return <CodesHub generalCodes={generalCodes.slice(0, 100)} total={generalCodes.length} />;
  if (section === "symptoms") return <>
    <SymptomsHub />
    <section className="workspace">
      <h2>Разбор симптомов</h2>
      <div className="work-grid">{symptoms.filter(item => item.status !== "draft").map(item => (
        <Link className="work-card" href={`/symptoms/${item.slug}/`} key={item.slug}><h3>{item.title}</h3><p>{item.summary}</p></Link>
      ))}</div>
    </section>
  </>;
  const data = sections[section as Section];
  if (!data) notFound();
  const items = data.items.filter(item => item.status !== "draft");
  const dashboard = section === "dashboard";
  const path = `/${section}/`;

  return (
    <div className="workspace">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd([{ label: "Главная", href: "/" }, { label: data.title, href: path }])) }} />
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
