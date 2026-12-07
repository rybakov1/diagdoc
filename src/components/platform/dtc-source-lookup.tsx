"use client";

import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { parseDiagnosticQuery } from "@/lib/diagnostic-query";

type Sources = { prefixes: string[]; sources: Record<string, { make: string; title: string; url: string }> };
type Shard = Record<string, Record<string, number>>;
type Match = { code: string; links: { label: string; url: string }[] };

const cache = new Map<string, Promise<unknown>>();

function fetchIndex<T>(name: string): Promise<T> {
  const existing = cache.get(name);
  if (existing) return existing as Promise<T>;
  const request = fetch(`/dtc-sources/${name}.json`).then(response => {
    if (!response.ok) throw new Error(`Source index unavailable: ${response.status}`);
    return response.json();
  }).catch(error => {
    cache.delete(name);
    throw error;
  });
  cache.set(name, request);
  return request;
}

export async function lookupSources(query: string, group = "", make = "") {
  const parsed = parseDiagnosticQuery(query);
  const partial = /^[pbcu][0-3][a-f0-9]{0,2}$/.test(parsed.text) ? parsed.text : "";
  const needles = (parsed.codes.length ? parsed.codes : partial ? [partial] : [])
    .map(code => code.toUpperCase()).filter(code => !group || code[0] === group);
  if (!needles.length) return [];
  const manifest = await fetchIndex<Sources>("sources");
  const prefixes = [...new Set(needles.map(code => code.slice(0, 2)))].filter(prefix => manifest.prefixes.includes(prefix));
  const shards = await Promise.all(prefixes.map(prefix => fetchIndex<Shard>(prefix.toLowerCase())));
  return shards.flatMap(shard => Object.entries(shard).flatMap(([code, references]) => {
    if (!needles.some(needle => code.startsWith(needle))) return [];
    const links = Object.entries(references).flatMap(([id, page]) => {
      const source = manifest.sources[id];
      return source && (!make || make === source.make)
        ? [{ label: `${source.make} · ${source.title}, с. ${page}`, url: `${source.url}#page=${page}` }]
        : [];
    });
    return links.length ? [{ code, links }] : [];
  }));
}

export function DtcSourceLookup({ query, group, make, showEmpty = false }: { query: string; group?: string; make?: string; showEmpty?: boolean }) {
  const [results, setResults] = useState<Match[]>([]);
  const [failure, setFailure] = useState(false);
  const [limit, setLimit] = useState(12);
  const [pending, setPending] = useState(true);

  useEffect(() => {
    let active = true;
    setPending(true);
    setFailure(false);
    setLimit(12);
    lookupSources(query, group, make).then(rows => {
      if (active) setResults(rows);
    }).catch(() => {
      if (active) setFailure(true);
    }).finally(() => {
      if (active) setPending(false);
    });
    return () => { active = false; };
  }, [query, group, make]);

  if (!query.trim()) return null;
  if (pending) return showEmpty ? <p role="status">Ищем код в документах…</p> : null;
  if (failure) return <p role="status">Таблицы производителей временно недоступны.</p>;
  if (!results.length) return showEmpty ? <p role="status">Совпадений нет. Введите код или начало кода, например P04.</p> : null;

  return (
    <section className="work-panel work-block" aria-label="Совпадения в документах">
      <h2>Код в заводских таблицах</h2>
      <p>Откройте страницу документа и сверьте двигатель, модельный год и блок управления.</p>
      {results.slice(0, limit).map(row => (
        <div className="dtc-source-row" key={row.code}>
          <strong><code>{row.code}</code></strong>
          <div className="related-links">
            {row.links.map(link => <a href={link.url} key={link.url}>{link.label}<ExternalLink size={16} aria-hidden="true" /></a>)}
          </div>
        </div>
      ))}
      {limit < results.length && <button className="work-button-secondary" type="button" onClick={() => setLimit(limit + 12)}>Показать ещё</button>}
    </section>
  );
}

export function DtcSourceDirectory() {
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState("");
  const [make, setMake] = useState("");
  return (
    <>
      <form className="work-toolbar dtc-source-form" role="search" onSubmit={event => {
        event.preventDefault();
        setQuery(term.trim());
      }}>
        <label className="work-input-wrap"><span className="sr-only">Код ошибки</span>
          <input className="ym-disable-keys" type="search" placeholder="Например, P0420 или U01" value={term} onChange={event => setTerm(event.target.value)} maxLength={24} required />
        </label>
        <select className="work-select" value={make} onChange={event => setMake(event.target.value)} aria-label="Производитель документа">
          <option value="">Все документы</option><option>Ford</option><option>GM</option>
        </select>
        <button className="work-button" type="submit">Найти код</button>
      </form>
      <DtcSourceLookup key={query} query={query} make={make} showEmpty />
    </>
  );
}
