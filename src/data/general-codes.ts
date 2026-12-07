import { codes } from "@/data/content";
import { dtcs } from "@/platform/seed";
import { referenceDtcPath } from "@/lib/code-links";

const publicEditorialCodes = codes.filter(item => item.status !== "draft");
const editorialSlugs = new Set(publicEditorialCodes.map(item => item.slug));

export function generalCodePath(id: string) {
  const slug = encodeURIComponent(id);
  return editorialSlugs.has(id) ? `/codes/${slug}/` : referenceDtcPath(id);
}

export const generalCodeAliases = dtcs.filter(item => !editorialSlugs.has(item.id));

const codeSearchAliases: Record<string, string> = {
  p0420: "низкая эффективность катализатора кат нейтрализатор",
  p0335: "датчик коленвала дпкв crankshaft position sensor ckp",
};

export type GeneralCodeResult = { code: string; title: string; summary: string; system: string; href: string; titleEn?: string; keywords?: string };
export const generalCodes: GeneralCodeResult[] = [
  ...dtcs.map(({ id, code, title, summary, system }) => {
    const editorial = publicEditorialCodes.find(item => item.slug === id);
    return { code, title: editorial?.title ?? title, summary: editorial?.summary ?? summary, system, href: generalCodePath(id), titleEn: editorial?.titleEn, keywords: codeSearchAliases[id] };
  }),
  ...publicEditorialCodes.filter(item => !dtcs.some(dtc => dtc.id === item.slug)).map(item => ({
    code: item.code, title: item.title, summary: item.summary, system: item.system, href: generalCodePath(item.slug), titleEn: item.titleEn, keywords: codeSearchAliases[item.slug],
  })),
];
