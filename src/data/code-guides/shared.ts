import type { CodeItem, Source } from "../demo-content";

export type DiagnosticAdvice = { causes: string[]; driving: string; algorithm?: string };

/** A rewritten code card. It replaces the record with the same slug without changing its URL. */
export type CodeGuide = CodeItem & { advice: DiagnosticAdvice };

export const guideBase = { status: "needs_review", updatedAt: "2026-12-09" } as const;
export const link = (label: string, href: string) => ({ label, href });
export const source = (title: string, url: string): Source => ({ title, url });
