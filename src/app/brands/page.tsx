import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { jacS5Path, jacS5Summary } from "@/data/jac-s5";
import { diagnosticMakes, makeCodesFor, makeCodesPath, type DiagnosticMake } from "@/data/make-codes";
import { psaCodes } from "@/data/psa-codes";
import { PsaEntry } from "@/components/platform/psa-entry";
import { Breadcrumbs } from "@/components/platform/breadcrumbs";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Каталог марок",
  description: "Коды ошибок по маркам и моделям. Бюллетени автопроизводителей, проверенные сценарии диагностики и ссылки на заводские документы.",
  path: "/brands/",
});

export default function Page() {
  return (
    <div className="workspace brands-page">
      <Breadcrumbs label="Каталог марок" path="/brands/" />
      <header className="work-page-head">
        <h1 className="work-heading">Каталог марок<span className="orange">.</span></h1>
      </header>
      <div className="brand-list">
        <PsaEntry note={`${psaCodes.length} кодов`} />
        {(Object.keys(diagnosticMakes) as DiagnosticMake[]).map(make => {
          const { name, logo } = diagnosticMakes[make];
          const codes = Array.from(new Set(makeCodesFor(make).flatMap(item => [item.code, ...(item.relatedCodes ?? [])])));
          if (codes.length === 0) return null;
          const preview = codes.slice(0, 3).join(", ") + (codes.length > 3 ? ` и ещё ${codes.length - 3}` : "");
          return (
            <Link href={makeCodesPath(make)} className="psa-entry" key={make}>
              <img className="make-code-logo" src={`/brands/${logo}.svg`} width={48} height={36} alt="" />
              <span><strong>{name}</strong><small>{preview}</small></span>
              <ChevronRight className="psa-chevron" size={20} aria-hidden="true" />
            </Link>
          );
        })}
        <Link href={jacS5Path} className="psa-entry">
          <span className="work-icon jac-brand-mark" aria-hidden="true">JAC</span>
          <span><strong>JAC S5</strong><small>{jacS5Summary}</small></span>
          <ChevronRight className="psa-chevron" size={20} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
