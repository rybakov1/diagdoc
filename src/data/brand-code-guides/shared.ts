import type { DiagnosticAdvice } from "../code-guides/shared";
import type { ContentItem } from "../demo-content";
import type { MakeCode } from "../make-codes";

export type BrandCodeGuideDetails = Required<Pick<ContentItem, "sections" | "faq">> & {
  advice: DiagnosticAdvice;
  related?: ContentItem["related"];
};

export type BrandCodeGuide = MakeCode & BrandCodeGuideDetails & { updatedAt: string };

export type BrandCodeRevision = Pick<BrandCodeGuide, "make" | "code" | "updatedAt"> & BrandCodeGuideDetails
  & Partial<Pick<MakeCode, "summary" | "checks" | "decision" | "sources">>;
