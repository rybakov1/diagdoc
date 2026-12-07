import { Suspense } from "react";
import { DiagnosisPage } from "@/components/platform/library";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({ title: "Диагностика", description: "Маршруты автомобильной диагностики и возможности рабочего пространства DiagDoc.", path: "/diagnosis/", noindex: true, nofollow: true });
export default function Page() { return <Suspense fallback={<div className="workspace">Загрузка…</div>}><DiagnosisPage/></Suspense>; }
