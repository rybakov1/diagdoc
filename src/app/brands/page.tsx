import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { jacS5Path, jacS5Summary } from "@/data/jac-s5";
import { psaCodes } from "@/data/psa-codes";
import { PsaEntry } from "@/components/platform/psa-entry";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Каталог марок",
  description: "Коды Peugeot и Citroën и справочные материалы для JAC S5.",
  path: "/brands/",
});

export default function Page() {
  return (
    <div className="workspace brands-page">
      <header className="work-page-head">
        <h1 className="work-heading">Каталог марок<span className="orange">.</span></h1>
      </header>
      <PsaEntry note={`${psaCodes.length} кодов`} />
      <Link href={jacS5Path} className="psa-entry">
        <span className="work-icon jac-brand-mark" aria-hidden="true">JAC</span>
        <span><strong>JAC S5</strong><small>{jacS5Summary}</small></span>
        <ChevronRight className="psa-chevron" size={20} aria-hidden="true" />
      </Link>
    </div>
  );
}
