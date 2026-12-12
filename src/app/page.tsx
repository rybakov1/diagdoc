import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { DiagnosticSearchForm, SearchExamples } from "@/components/platform/diagnostic-search";
import { DashboardMark } from "@/components/platform/dashboard-mark";
import { generalCodePath } from "@/data/general-codes";
import { diagnosticMakes, makeCodesPath } from "@/data/make-codes";
import { jacS5Path } from "@/data/jac-s5";
import { pageMetadata } from "@/lib/seo";
import "./home.css";

export const metadata = pageMetadata({
  title: "Расшифровка кодов ошибок OBD-II, симптомы и диагностика авто — DiagDoc",
  absoluteTitle: true,
  description: "Расшифровки кодов OBD-II, неисправности по симптомам, сигналы приборной панели и первые проверки. Поиск по коду, системе и марке автомобиля.",
  path: "/",
});

const sections = [
  {
    href: "/codes/", title: "Коды ошибок", detail: "Расшифровка OBD-II",
    icon: <><path d="M3 19v13m0-7h6m8-18h14m-7 0v6"/><path d="M9 17h6l4-4h14v5h5v5h3l2-5h2v18h-3l-2-5h-3v6H19l-5-6H9z" fill="#eaf2ff"/><path d="M25 19v7m0 5h.01" strokeWidth="3" /></>,
  },
  {
    href: "/symptoms/", title: "Симптомы", detail: "Поиск по признакам",
    icon: <><path d="M3 25h10l6-17 9 32 6-20 3 5h8" strokeWidth="3"/></>,
  },
  {
    href: "/dashboard/", title: "Индикаторы", detail: "Значки на панели",
    icon: <><path d="M6 36a20 20 0 1 1 36 0Z" fill="#eaf2ff"/><path d="m24 28 10-12M10 26h3m0-9 2 2m9-7v3m14 11h-3"/><circle cx="24" cy="28" r="3" fill="white"/></>,
  },
  {
    href: "/brands/", title: "Марки авто", detail: "Каталоги по маркам",
    icon: <><path d="m8 21 4-10q1-2 4-2h16q3 0 4 2l4 10M9 20l-5-1m35 1 5-1M7 34v5h6v-4m22 0v4h6v-5"/><path d="M8 21h32l3 5v8H5v-8z" fill="#eaf2ff"/><path d="m10 26 5 1m18 0 5-1m-18 4h8"/></>,
  },
];

const codes = [
  ["P0300", "Случайные пропуски зажигания"],
  ["P0171", "Слишком бедная смесь, банк 1"],
  ["P0420", "Низкая эффективность катализатора"],
  ["P0301", "Пропуски зажигания в первом цилиндре"],
  ["P0335", "Цепь датчика положения коленвала"],
  ["P0562", "Низкое напряжение бортовой сети"],
];

const indicators = [
  ["check-engine", "Check Engine"],
  ["oil-pressure", "Давление масла"],
  ["battery", "Заряд аккумулятора"],
  ["abs", "Антиблокировочная система ABS"],
  ["tire-pressure", "Давление в шинах"],
  ["coolant-temperature", "Температура охлаждающей жидкости"],
];

const makes = [
  ...(["audi", "ford", "hyundai", "kia", "toyota", "volkswagen"] as const)
    .map(make => ({ ...diagnosticMakes[make], href: makeCodesPath(make) })),
  { name: "Peugeot", logo: "peugeot", href: "/codes/peugeot-citroen/" },
  { name: "Citroën", logo: "citroen", href: "/codes/peugeot-citroen/" },
  { name: "JAC S5", logo: "", href: jacS5Path },
];

function SectionTitle({ title, href, more }: { title: string; href: string; more: string }) {
  return (
    <div className="home-section-head">
      <h2>{title}</h2>
      <Link href={href}>{more}<ArrowRight size={17} aria-hidden="true" /></Link>
    </div>
  );
}

export default function Page() {
  return (
    <div className="home-page">
      <section className="home-intro">
        <div className="site-container">
          <div className="home-intro-copy">
            <h1>Справочник по<br />автодиагностике</h1>
            <p>Расшифровка кодов OBD-II, причины неисправностей и&nbsp;порядок проверок.</p>
            <DiagnosticSearchForm />
            <SearchExamples />
          </div>
          <img className="home-drawing" src="/illustrations/diagdoc-car.webp" width="1536" height="1024" alt="" fetchPriority="high" />
        </div>
      </section>

      <div className="site-container">
        <nav className="home-entry-grid" aria-label="Разделы диагностики">
          {sections.map(({ href, title, detail, icon }) => (
            <Link key={href} href={href}>
              <svg width="45" height="45" viewBox="0 0 48 48" fill="none" stroke="currentColor"
                strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
              <span>{title}<small>{detail}</small></span>
              <ChevronRight size={18} aria-hidden="true" />
            </Link>
          ))}
        </nav>

        <div className="home-lists">
          <section>
            <SectionTitle title="Популярные коды" href="/codes/" more="Все коды" />
            {codes.map(([code, title]) => (
              <Link className="home-row" key={code} href={generalCodePath(code.toLowerCase())}>
                <code>{code}</code>{title}<ChevronRight size={18} aria-hidden="true" />
              </Link>
            ))}
          </section>
          <section>
            <SectionTitle title="Значки на панели" href="/dashboard/" more="Все значки" />
            {indicators.map(([slug, title]) => (
              <Link className="home-row" key={slug} href={`/dashboard/${slug}/`}>
                <DashboardMark slug={slug} />{title}<ChevronRight size={18} aria-hidden="true" />
              </Link>
            ))}
          </section>
        </div>
        <section className="home-makes">
          <SectionTitle title="Марки автомобилей" href="/brands/" more="Все марки" />
          <div>
            {makes.map(({ name, logo, href }) => (
              <Link key={name} href={href}>
                {logo ? <img src={`/brands/${logo}.svg`} alt="" width="50" height="36" loading="lazy" /> : <b aria-hidden="true">JAC</b>}
                {name}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
