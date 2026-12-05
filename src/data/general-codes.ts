import { codes as legacyCodes } from "@/data/content";
import { dtcs } from "@/platform/seed";

const publicEditorialCodes = legacyCodes.filter(item => item.status !== "draft");
const editorialSlugs = new Set(publicEditorialCodes.map(item => item.slug));

export function generalCodePath(id: string) {
  const slug = encodeURIComponent(id);
  return editorialSlugs.has(id) ? `/codes/${slug}/` : `/references/dtc/${slug}/`;
}

export const generalCodeAliases = dtcs.filter(item => !editorialSlugs.has(item.id));

export const generalCodes = [
  ...dtcs.map(({ id, code, title, summary, system }) => ({
    code, title, summary, system, href: generalCodePath(id),
  })),
  ...publicEditorialCodes.filter(item => !dtcs.some(dtc => dtc.id === item.slug)).map(item => ({
    code: item.code, title: item.title, summary: item.summary, system: item.system, href: generalCodePath(item.slug),
  })),
];
