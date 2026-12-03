import { psaCodes } from "@/data/psa-codes";
import { PsaEntry } from "@/components/platform/psa-entry";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Каталог марок",
  description: "Peugeot и Citroën.",
  path: "/brands/",
});

export default function Page() {
  return (
    <div className="workspace brands-page">
      <header className="work-page-head">
        <h1 className="work-heading">Каталог марок<span className="orange">.</span></h1>
      </header>
      <PsaEntry note={`${psaCodes.length} кодов`} />
    </div>
  );
}
