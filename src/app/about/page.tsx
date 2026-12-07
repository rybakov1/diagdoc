import Link from "next/link";
import { Breadcrumbs } from "@/components/platform/breadcrumbs";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({ title: "О проекте и источниках", description: "Как DiagDoc подбирает заводские документы, проверяет применимость кодов и составляет маршруты диагностики.", path: "/about/" });

export default function About() {
  return <div className="shell simple-page">
    <Breadcrumbs label="О проекте" path="/about/" />
    <h1>О DiagDoc</h1>
    <p>DiagDoc помогает понять, что означает код ошибки и с какой проверки начать. Для марочных случаев указываем модели, двигатели, годы и рынок, если эти сведения есть в исходном документе.</p>
    <h2>Источники и проверка материалов</h2>
    <p>Карточки опираются на заводские таблицы мониторов, сервисные бюллетени и технические материалы производителей компонентов. Они приведены в конце соответствующих статей. Общие определения и диапазоны кодов описаны в SAE J2012. Применимость проверяйте по сервисной документации вашего автомобиля.</p>
    <ul>
      <li><a href="https://saemobilus.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions">SAE J2012 — определения диагностических кодов</a></li>
      <li><a href="https://gsi.ext.gm.com/gmspo/mode6/">GM — заводские таблицы параметров и мониторов</a></li>
      <li><a href="https://www.nhtsa.gov/nhtsa-datasets-and-apis#manufacturer-communications">NHTSA — сервисные бюллетени производителей</a></li>
    </ul>
    <h2>Как читать алгоритмы</h2>
    <p>Алгоритмы помогают сопоставить симптомы, ошибки и измерения. Пороговые значения, схемы подключения и порядок работ сверяйте по руководству для конкретного двигателя или блока.</p>
    <Link className="text-link" href="/algorithms/">Алгоритмы диагностики</Link>
  </div>;
}
