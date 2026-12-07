import Link from "next/link";
import { DtcSourceDirectory } from "@/components/platform/dtc-source-lookup";
import { breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";

const path = "/codes/sources/";
const title = "Заводские таблицы кодов ошибок";
const description = "Найдите страницу документа Ford или GM по коду OBD-II и проверьте, как производитель описывает условия регистрации ошибки.";

export const metadata = pageMetadata({ path, title, description, noindex: true });

export default function Page() {
  const crumbs = [{ label: "Главная", href: "/" }, { label: "Коды ошибок", href: "/codes/" }, { label: title, href: path }];
  return (
    <div className="workspace">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd(crumbs)) }} />
      <nav className="work-breadcrumbs" aria-label="Хлебные крошки">
        <Link href="/">Главная</Link><span aria-hidden="true">/</span><Link href="/codes/">Коды ошибок</Link><span aria-hidden="true">/</span><span aria-current="page">{title}</span>
      </nav>
      <div className="work-page-head"><div><h1 className="work-heading">{title}</h1><p className="work-subtitle">{description}</p></div></div>
      <DtcSourceDirectory />
      <section className="work-panel work-block">
        <h2>Как пользоваться таблицами</h2>
        <p>В отчёте сканера запишите код вместе с блоком, статусом и дополнительным суффиксом. Например, суффикс может отличать обрыв цепи от недостоверного сигнала при одном основном коде.</p>
        <p>Одинаковый код может встречаться в нескольких программах диагностики. В документах GM найдите группу двигателя и столбец с условиями запуска монитора. В справочнике Ford уточните, где проверяется код: при включённом зажигании, при работающем двигателе или в непрерывном контроле.</p>
        <p>Для первичной проверки по симптомам откройте <Link className="work-text-link" href="/guides/read-codes/">инструкцию по чтению кодов</Link>.</p>
      </section>
    </div>
  );
}
