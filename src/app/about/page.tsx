import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({ title:"О проекте DiagDoc", description:"Учебный справочник по диагностике. Черновики хранятся в браузере.", path:"/about/" });
export default function About(){return <div className="shell simple-page"><h1>О проекте<span className="orange">.</span></h1><p>Учебные материалы, не заводские методики. Черновики хранятся в этом браузере.</p><Link className="text-link" href="/algorithms/">Алгоритмы →</Link></div>}
