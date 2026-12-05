"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Activity, ArrowRight, BookOpen, ClipboardList, GitBranch, ListChecks, Search, Wrench } from "lucide-react";
import { guides, indicators } from "@/data/content";
import { jacS5Aliases, jacS5Articles, jacS5Path, jacS5Summary } from "@/data/jac-s5";
import { generalCodes } from "@/data/general-codes";
import { psaCatalogPath, psaCodes } from "@/data/psa-codes";
import { normalizeText, parseDiagnosticQuery, psaSearchAliases, symptomKeywords } from "@/lib/diagnostic-query";
import { algorithms as seedAlgorithms, articles, cases, checks, symptoms } from "@/platform/seed";
import { useWorkspace } from "@/platform/store";

const resultTypes = {
  code: { label: "Общий код", icon: Activity },
  brand: { label: "Peugeot и Citroën", icon: Activity },
  symptom: { label: "Симптом", icon: ListChecks },
  algorithm: { label: "Алгоритм", icon: GitBranch },
  check: { label: "Проверка", icon: Wrench },
  article: { label: "Материал", icon: BookOpen },
  case: { label: "Учебный случай", icon: ClipboardList },
  indicator: { label: "Индикатор", icon: Activity },
};

type Result = {
  href: string;
  title: string;
  summary: string;
  type: keyof typeof resultTypes;
  code?: string;
  system?: string;
  keywords?: string;
};

const baseResults: Result[] = [
  ...generalCodes.map(item => ({ ...item, type: "code" as const })),
  ...psaCodes.map(item => ({
    type: "brand" as const, code: item.code, href: `${psaCatalogPath}${item.code.toLowerCase()}/`,
    title: item.subject, summary: item.detail, system: item.system, keywords: psaSearchAliases.join(" "),
  })),
  ...symptoms.map(item => ({
    type: "symptom" as const, href: `/references/symptom/${item.id}/`, title: item.title,
    summary: item.summary, system: item.system, keywords: symptomKeywords(item.id),
  })),
  ...checks.map(item => ({ type: "check" as const, href: `/checks/${item.id}/`, title: item.title, summary: item.goal, system: item.system })),
  ...articles.map(item => ({ type: "article" as const, href: `/knowledge/${item.id}/`, title: item.title, summary: item.summary, keywords: item.tags.join(" ") })),
  ...cases.map(item => ({ type: "case" as const, href: `/cases/${item.id}/`, title: item.title, summary: item.story[0], keywords: item.story.join(" ") })),
  ...guides.filter(item => item.status !== "draft").map(item => ({ type: "article" as const, href: `/guides/${item.slug}/`, title: item.title, summary: item.summary })),
  { type: "article", href: jacS5Path, title: "Справочник JAC S5", summary: jacS5Summary, keywords: jacS5Aliases },
  ...jacS5Articles.map(guide => ({
    type: "article" as const, href: guide.path, title: guide.title, summary: guide.summary,
    keywords: `${jacS5Aliases} ${guide.keywords}`,
  })),
  ...indicators.filter(item => item.status !== "draft").map(item => ({ type: "indicator" as const, href: `/dashboard/${item.slug}/`, title: item.title, summary: item.summary })),
];

const brandWords = new Set(psaSearchAliases.map(normalizeText));

function matchResults(query: string, results: Result[]) {
  const { codes, text } = parseDiagnosticQuery(query);
  const words = text.split(" ");
  const brandRequested = words.some(word => brandWords.has(word));
  const terms = codes.length && brandRequested ? words.filter(word => !brandWords.has(word)) : words;

  return results.flatMap(item => {
    const title = normalizeText(item.title);
    const haystack = normalizeText([item.code, item.title, item.summary, item.system, item.keywords, resultTypes[item.type].label].join(" "));
    if (!terms.every(term => haystack.includes(term))) return [];
    const exactCode = item.code && codes.includes(item.code.toLowerCase());
    const rank = exactCode
      ? item.type === "brand" ? (brandRequested ? 500 : 390) : 400
      : title === text ? 300
      : title.includes(text) ? 250
      : item.type === "symptom" ? 220
      : 100;
    return [{ item, rank }];
  }).sort((a, b) => b.rank - a.rank).map(({ item }) => item);
}

export function SearchExamples() {
  return (
    <div className="search-examples" aria-label="Примеры">
      <Link href="/references/dtc/p0301/"><code>P0301</code></Link>
      <Link href="/codes/peugeot-citroen/p1351/"><code>P1351</code> Peugeot/Citroën</Link>
      <Link href="/references/symptom/no-start/">Двигатель не запускается</Link>
    </div>
  );
}

export function DiagnosticSearchForm({ initialQuery = "" }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const router = useRouter();

  return (
    <form className="diagnostic-search-form" action="/search/" method="get" role="search" onSubmit={event => {
      event.preventDefault();
      if (query.trim()) router.push(`/search/?${new URLSearchParams({ q: query })}`);
    }}>
      <label htmlFor="diagnostic-query">Код ошибки или симптом</label>
      <div className="diagnostic-search-controls">
        <div className="work-input-wrap">
          <Search size={20} aria-hidden="true" />
          <input id="diagnostic-query" className="ym-disable-keys" name="q" type="search" value={query} onChange={event => setQuery(event.target.value)}
            placeholder="Например, P0301 или не заводится" autoComplete="off" maxLength={120} required />
        </div>
        <button className="work-button" type="submit">Найти</button>
      </div>
    </form>
  );
}

function SearchResults({query}: {query: string}) {
  const { algorithms } = useWorkspace();
  const [limit, setLimit] = useState(20);
  if (!query.trim()) return <SearchExamples />;

  const algorithmResults: Result[] = algorithms.filter(item => item.status === "published").map(item => ({
    type: "algorithm", title: item.title, summary: item.summary, system: item.system,
    href: seedAlgorithms.some(seed => seed.id === item.id) ? `/algorithms/${item.id}/` : `/algorithms/view/?${new URLSearchParams({id: item.id})}`,
    keywords: [...item.dtcIds, ...item.symptomIds.map(symptomKeywords)].join(" "),
  }));
  const results = matchResults(query, [...baseResults, ...algorithmResults]);

  return (
    <section className="search-results-section" aria-labelledby="results-heading">
      <h2 id="results-heading">Результаты для «<span className="ym-hide-content">{query}</span>»</h2>
      <p className="result-count" role="status">Найдено: {results.length}</p>
      {results.length ? (
        <>
          <ul className="diagnostic-results">
            {results.slice(0, limit).map(item => {
              const { label, icon: Icon } = resultTypes[item.type];
              return <li key={item.href} className={item.href.startsWith("/algorithms/view/") ? "ym-hide-content" : undefined}>
                <Link href={item.href} prefetch={false}>
                  <span className="result-mark">{item.code ? <code className="code-badge">{item.code}</code> : <Icon size={22} aria-hidden="true" />}</span>
                  <span className="result-copy">
                    <small>{label}{item.system && <> · {item.system}</>}</small>
                    <strong>{item.title}</strong>
                    <span>{item.summary}</span>
                  </span>
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </li>;
            })}
          </ul>
          {limit < results.length && <button className="work-button-secondary result-more" type="button" onClick={() => setLimit(limit + 20)}>Показать ещё</button>}
        </>
      ) : (
        <div className="work-panel work-block">
          <p>Совпадений нет. Проверьте написание кода или попробуйте описать симптом другими словами.</p>
          <div className="work-controls">
            <Link className="work-button-secondary" href="/search/">Сбросить запрос</Link>
            <Link className="work-button-secondary" href="/symptoms/">Искать по симптомам</Link>
          </div>
        </div>
      )}
    </section>
  );
}

function SearchPageContent() {
  const query = useSearchParams().get("q") ?? "";
  return <>
    <DiagnosticSearchForm key={`form-${query}`} initialQuery={query} />
    <SearchResults key={`results-${query}`} query={query} />
  </>;
}

export function DiagnosticSearchPage() {
  return (
    <div className="workspace search-page">
      <h1 className="work-heading">Поиск по справочнику</h1>
      <Suspense fallback={<DiagnosticSearchForm />}>
        <SearchPageContent />
      </Suspense>
    </div>
  );
}
