import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PsaBrandLogos } from "./psa-brand-logos";

export function PsaEntry({ note }: { note?: string }) {
  return (
    <Link href="/codes/peugeot-citroen/" className="psa-entry">
      <PsaBrandLogos className="psa-entry-icon" />
      <span><strong>Peugeot и Citroën</strong>{note ? <small>{note}</small> : null}</span>
      <ChevronRight aria-hidden="true" size={20} className="psa-chevron" />
    </Link>
  );
}
