"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Activity, ArrowRight, BookOpen, ClipboardList, GitBranch, ListChecks, Search, Wrench } from "lucide-react";
import { normalizeText, parseDiagnosticQuery, symptomKeywords } from "@/lib/diagnostic-query";
import { algorithms as seedAlgorithms } from "@/platform/seed";
import { useWorkspace } from "@/platform/store";
import { DtcSourceLookup } from "./dtc-source-lookup";

const resultTypes = {
  code: { label: "Общий код", icon: Activity },
  brand: { label: "Код по марке", icon: Activity },
  symptom: { label: "Симптом", icon: ListChecks },
  algorithm: { label: "Алгоритм", icon: GitBranch },
  check: { label: "Проверка", icon: Wrench },
  article: { label: "Материал", icon: BookOpen },
  case: { label: "Учебный случай", icon: ClipboardList },
  indicator: { label: "Индикатор", icon: Activity },
};

export type SearchResult = {
  href: string;
  title: string;
  summary: string;
  type: keyof typeof resultTypes;
  code?: string;
  system?: string;
  keywords?: string;
  relatedCodes?: string[];
  makeName?: string;
  makeAliases?: readonly string[];
};

const codeSearchWords = new Set(["код", "коды", "ошибка", "ошибки", "ошибок", "dtc", "obd", "obd-ii"]);

let searchRequest: Promise<SearchResult[]> | undefined;
function fetchSearchCatalog(): Promise<SearchResult[]> {
  searchRequest ??= fetch("/search/index.json").then(response => {
    if (!response.ok) throw new Error(`Search index unavailable: ${response.status}`);
    return response.json();
  }).catch(error => {
    searchRequest = undefined;
    throw error;
  });
  return searchRequest;
}

export function matchResults(query: string, results: SearchResult[], group = "", make = "") {
  const { codes, text } = parseDiagnosticQuery(query);
  const words = text.match(/[\p{L}\p{N}-]+/gu) ?? [];
  if (!words.length) return [];
  const brandWords = new Set(results.flatMap(item => item.makeAliases?.map(normalizeText) ?? []));
  const requestedMakes = words.filter(word => brandWords.has(word));
  const meaningful = words.filter(word => !codeSearchWords.has(word));
  const terms = codes.length ? meaningful.filter(word => !brandWords.has(word)) : meaningful;
  const codePrefix = /^[pbcu][0-9a-f]{0,3}$/.test(text) ? text : "";
  if (!terms.length) return [];

  return results.flatMap(item => {
    const itemCodes = [item.code, ...(item.relatedCodes ?? [])].filter((code): code is string => !!code);
    if (group && !itemCodes.some(code => code.startsWith(group))) return [];
    if (make && make !== item.makeName) return [];
    if (codePrefix && !itemCodes.some(code => code.toLowerCase().startsWith(codePrefix))) return [];
    const title = normalizeText(item.title);
    const aliases = item.makeAliases?.map(normalizeText) ?? [];
    const matchesMake = requestedMakes.some(make => aliases.includes(make));
    if (codes.length && requestedMakes.length && item.type === "brand" && !matchesMake) return [];
    const haystack = normalizeText([
      item.code, item.title, item.summary, item.system, item.keywords, item.makeName, resultTypes[item.type].label,
      ...aliases, ...(item.relatedCodes ?? []),
    ].join(" "));
    if (!terms.every(term => haystack.includes(term))) return [];
    const exactCode = itemCodes.some(code => codes.includes(code.toLowerCase()));
    const rank = exactCode
      ? item.type === "brand" ? (matchesMake ? 500 : 390) : 400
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
      <span>Примеры</span>
      <Link href="/references/dtc/p0301/">P0301</Link>
      <Link href="/codes/p0171/">P0171</Link>
      <Link href="/references/symptom/no-start/">Не заводится</Link>
    </div>
  );
}

export function DiagnosticSearchForm({ initialQuery = "", suggestions = [] }: { initialQuery?: string; suggestions?: string[] }) {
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
          <input id="diagnostic-query" className="ym-disable-keys" name="q" type="search" value={query} onChange={event => setQuery(event.target.value)} list={suggestions.length ? "diagnostic-suggestions" : undefined}
            placeholder="Код ошибки или симптом" autoComplete="off" maxLength={120} required enterKeyHint="search" />
          {suggestions.length > 0 && <datalist id="diagnostic-suggestions">
            {suggestions.filter(code => code.startsWith(parseDiagnosticQuery(query).text.toUpperCase())).slice(0, 10).map(code => <option value={code} key={code} />)}
          </datalist>}
        </div>
        <button className="work-button" type="submit">Найти</button>
      </div>
    </form>
  );
}

function SearchResults({ query, catalog, initialGroup }: { query: string; catalog: SearchResult[]; initialGroup: string }) {
  const { algorithms } = useWorkspace();
  const [limit, setLimit] = useState(20);
  const [group, setGroup] = useState(initialGroup);
  const [make, setMake] = useState("");
  if (!query.trim()) return <SearchExamples />;

  const algorithmResults: SearchResult[] = algorithms.filter(item => item.status === "published").map(item => ({
    type: "algorithm", title: item.title, summary: item.summary, system: item.system,
    href: seedAlgorithms.some(seed => seed.id === item.id) ? `/algorithms/${item.id}/` : `/algorithms/view/?${new URLSearchParams({id: item.id})}`,
    keywords: [...item.dtcIds, ...item.symptomIds.map(symptomKeywords)].join(" "),
  }));
  const results = matchResults(query, [...catalog, ...algorithmResults], group, make);
  const { codes: queryCodes } = parseDiagnosticQuery(query);
  const makes = [...new Set(catalog.flatMap(item => item.makeName ? [item.makeName] : []))].sort();
  const manufacturer = make === "Ford" ? "Ford" : make === "Chevrolet" || make === "Buick" ? "GM" : "";

  return (
    <section className="search-results-section" aria-labelledby="results-heading">
      <h2 id="results-heading">Результаты для «<span className="ym-hide-content">{query}</span>»</h2>
      <div className="work-toolbar dtc-search-filters">
        <select className="work-select" value={group} aria-label="Группа кодов" onChange={event => { setGroup(event.target.value); setLimit(20); }}>
          <option value="">Все группы</option>{["P", "B", "C", "U"].map(group => <option key={group}>{group}</option>)}
        </select>
        <select className="work-select" value={make} aria-label="Марка автомобиля" onChange={event => { setMake(event.target.value); setLimit(20); }}>
          <option value="">Все марки</option>{makes.map(make => <option key={make}>{make}</option>)}
        </select>
      </div>
      <p className="result-count" role="status">Найдено: {results.length}</p>
      {results.length ? (
        <>
          <ul className="diagnostic-results">
            {results.slice(0, limit).map(item => {
              const { label, icon: Icon } = resultTypes[item.type];
              const badge = item.relatedCodes?.find(code => queryCodes.includes(code.toLowerCase())) ?? item.code;
              return <li key={item.href} className={item.href.startsWith("/algorithms/view/") ? "ym-hide-content" : undefined}>
                <Link href={item.href} prefetch={false}>
                  <span className="result-mark">{badge ? <code className="code-badge">{badge}</code> : <Icon size={22} aria-hidden="true" />}</span>
                  <span className="result-copy">
                    <small>{item.makeName ?? label}{item.system && <> · {item.system}</>}</small>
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
      {(!make || manufacturer) && <DtcSourceLookup query={query} group={group} make={manufacturer} />}
    </section>
  );
}

function SearchPageContent() {
  const params = useSearchParams();
  const query = params.get("q") ?? "";
  const requestedGroup = params.get("group") ?? "";
  const initialGroup = /^[PBCU]$/.test(requestedGroup) ? requestedGroup : "";
  const [catalog, setCatalog] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState(false);
  useEffect(() => {
    if (!query) document.getElementById("diagnostic-query")?.focus({ preventScroll: true });
  }, [query]);
  useEffect(() => {
    let active = true;
    fetchSearchCatalog().then(rows => {
      if (active) setCatalog(rows);
    }).catch(() => {
      if (active) setFailure(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);
  const suggestions = [...new Set(catalog.flatMap(item => item.code ? [item.code] : []))].sort();
  return <>
    <DiagnosticSearchForm key={`form-${query}`} initialQuery={query} suggestions={suggestions} />
    {!query ? <SearchExamples /> : loading ? <p role="status">Загружаем справочник…</p> : failure ? (
      <p role="status">Справочник временно недоступен. <Link href="/codes/">Открыть каталог кодов</Link></p>
    ) : <SearchResults key={`results-${query}-${initialGroup}`} query={query} catalog={catalog} initialGroup={initialGroup} />}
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
