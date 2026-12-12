import type { BrandCodeGuide } from "./shared";

const m74Manual = "https://rv-auto.ru/books/58%20Elektronnaia_sistema_upravleniia_16_klapannym_dvigatelem_avtomobilei_LADA_GRANTA_LADA_KALINA_2_s_kontrollerom_M74_ustroistvo_i_diagnostika.pdf";

type LadaCard = Omit<BrandCodeGuide, "make" | "vehicle" | "applicability" | "sources" | "updatedAt">;

export function m74(page: number, entry: LadaCard): BrandCodeGuide {
  return {
    ...entry,
    make: "lada",
    vehicle: "Granta и Kalina II 16V",
    applicability: "Granta и Kalina II с 16-клапанным двигателем и ЭБУ М74 Евро-4 по ТИ 3100.25100.12052. Если в паспорте блока другая маркировка, проверяйте распиновку и условия записи кода по документации к нему.",
    updatedAt: "2026-12-11",
    sources: [{
      title: "ИТЦ АВТО, ТИ 3100.25100.12052, карта " + entry.code,
      url: m74Manual + "#page=" + page,
    }],
  };
}
