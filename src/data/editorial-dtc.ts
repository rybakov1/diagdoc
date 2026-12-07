import type { CodeItem, ContentItem, Source } from "./demo-content";

const reviewedOn = "2026-12-07";
export const reviewed = { status: "published", verificationStatus: "verified", updatedAt: reviewedOn, verifiedAt: reviewedOn } as const;
export const section = (heading: string, ...paragraphs: string[]) => ({ heading, paragraphs });
export const link = (label: string, href: string) => ({ label, href });

const gm2018 = "https://gsi.ext.gm.com/gmspo/mode6/pdf/2018/18OBDG03A%20Engine%20Diagnostics.pdf";
const gm2019b = "https://gsi.ext.gm.com/gmspo/mode6/pdf/2019/19OBDG03B%20Diagnostics.pdf";
const gm2019c = "https://gsi.ext.gm.com/gmspo/mode6/pdf/2019/19OBDG03C%20Diagnostics.pdf";
const ford = "https://www.performanceparts.ford.com/download/boss302spdfs/2014/2014%20BOSS%20302S%20OBDII%20Codes.pdf";
const documentPage = (title: string, url: string, page: number): Source => ({ title: `${title}, с. ${page}`, url: `${url}#page=${page}` });

export const gm = (page: number) => documentPage("GM · таблицы мониторов 2018 03A", gm2018, page);
export const gmB = (page: number) => documentPage("GM · таблицы мониторов 2019 03B", gm2019b, page);
export const gmC = (page: number) => documentPage("GM · таблицы мониторов 2019 03C", gm2019c, page);
export const fordCode = (page: number) => documentPage("Ford · справочник DTC 2014", ford, page);

export function dtc(code: string, title: string, titleEn: string, system: string, summary: string, source: Source, sections: ContentItem["sections"], related: ContentItem["related"]): CodeItem {
  return { ...reviewed, code, slug: code.toLowerCase(), title, titleEn, category: system, system, group: code[0] as CodeItem["group"], summary, sections, sources: [source], related };
}

export function monitorArticle(
  code: string, title: string, titleEn: string, system: string, source: Source,
  [summary, monitor, firstCheck, confirmation]: [string, string, string, string],
  related: ContentItem["related"],
): CodeItem {
  return dtc(code, title, titleEn, system, summary, source, [
    section("Как блок обнаруживает неисправность", monitor),
    section("Что проверить сначала", firstCheck),
    section("Как подтвердить причину", confirmation),
  ], related);
}
