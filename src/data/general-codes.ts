import { codes as legacyCodes } from "@/data/content";
import { dtcs } from "@/platform/seed";

export const generalCodes = [
  ...dtcs.map(({ id, code, title, summary, system }) => ({
    code, title, summary, system, href: `/references/dtc/${id}/`,
  })),
  ...legacyCodes.filter(item => item.status !== "draft" && !dtcs.some(dtc => dtc.id === item.slug)).map(item => ({
    code: item.code, title: item.title, summary: item.summary, system: item.system, href: `/codes/${item.slug}/`,
  })),
];
