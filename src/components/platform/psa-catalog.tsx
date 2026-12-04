"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { PsaCode } from "@/data/psa-codes";
import { normalizeText, parseDiagnosticQuery, psaSearchAliases } from "@/lib/diagnostic-query";

const pageSize = 24;

function readFilters() {
  const params = new URLSearchParams(window.location.search);
  const page = Number(params.get("page"));
  return { query: params.get("q") ?? "", system: params.get("system") ?? "", page: Number.isSafeInteger(page) && page > 0 ? page : 1 };
}

export function PsaCatalog({ items }: { items: PsaCode[] }) {
  const [filters, setFilters] = useState({ query: "", system: "", page: 1 });
  const [ready, setReady] = useState(false);
  const systems = [...new Set(items.map(item => item.system))].sort((a, b) => a.localeCompare(b, "ru"));
  const { query } = filters;
  const system = systems.includes(filters.system) ? filters.system : "";

  useEffect(() => {
    const sync = () => {
      setFilters(readFilters());
      setReady(true);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  function updateFilters(next: typeof filters) {
    setFilters(next);
    const url = new URL(window.location.href);
    for (const [key, value] of [["q", next.query], ["system", next.system], ["page", next.page > 1 ? String(next.page) : ""]]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(null, "", url);
  }

  const words = parseDiagnosticQuery(query).text.split(" ").filter(Boolean);
  const matches = items.filter(item => {
    if (system && item.system !== system) return false;
    const haystack = normalizeText([item.code, item.subject, item.detail, item.system, ...psaSearchAliases].join(" "));
    return words.every(word => haystack.includes(word));
  });
  const totalPages = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(filters.page, totalPages);
  const shown = matches.slice((page - 1) * pageSize, page * pageSize);
  const hasFilters = Boolean(query || system);
  return (
    <section aria-label="Фильтры и коды Peugeot и Citroën">
      <div className="work-toolbar psa-toolbar">
        <label className="work-input-wrap">
          <Search size={19} aria-hidden="true" />
          <input className="ym-disable-keys" type="search" value={query} aria-label="Код или описание" placeholder="Код или описание, например P1351" disabled={!ready}
            onChange={event => updateFilters({ query: event.target.value, system, page: 1 })} />
        </label>
        <select className="work-select" aria-label="Система автомобиля" value={system} disabled={!ready}
          onChange={event => updateFilters({ query, system: event.target.value, page: 1 })}>
          <option value="">Все системы</option>
          {systems.map(name => <option key={name}>{name}</option>)}
        </select>
      </div>
      <div className="catalog-filters">
        <p id="psa-results" className="psa-count" role="status">
          Найдено: {matches.length} из {items.length}{query.trim() && <> · Запрос «<span className="ym-hide-content">{query}</span>»</>}{system && <> · {system}</>}
        </p>
        {hasFilters && <button className="work-button-secondary" type="button" onClick={() => updateFilters({ query: "", system: "", page: 1 })}>Сбросить фильтры</button>}
      </div>
      {shown.length ? (
        <div className="psa-list">
          {shown.map(item => (
            <Link className="psa-row" key={item.code} href={`/codes/peugeot-citroen/${item.code.toLowerCase()}/`} prefetch={false}>
              <span className="psa-code">{item.code}</span>
              <span className="psa-row-text"><strong>{item.subject}</strong><span>{item.detail}</span></span>
              <span className="psa-row-system">{item.system}</span>
              <ChevronRight aria-hidden="true" size={18} />
            </Link>
          ))}
        </div>
      ) : <p className="work-empty work-panel">Подходящих кодов нет. Проверьте написание кода или сбросьте фильтры.</p>}
      {totalPages > 1 && (
        <nav className="pagination psa-pagination" aria-label="Страницы каталога">
          <button className="work-button-secondary" type="button" disabled={page === 1} onClick={() => updateFilters({ query, system, page: page - 1 })}>
            <ChevronLeft aria-hidden="true" size={16} /> Назад
          </button>
          <span>Страница {page} из {totalPages}</span>
          <button className="work-button-secondary" type="button" disabled={page === totalPages} onClick={() => updateFilters({ query, system, page: page + 1 })}>
            Далее <ChevronRight aria-hidden="true" size={16} />
          </button>
        </nav>
      )}
    </section>
  );
}
