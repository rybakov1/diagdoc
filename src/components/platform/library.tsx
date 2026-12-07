"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Activity, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, CircleAlert, ClipboardList, Copy, FileText, Gauge, GitBranch, ListChecks, Plus, Search, ShieldAlert, Wrench } from "lucide-react";
import { Background, Controls, ReactFlow } from "@xyflow/react";
import { psaCatalogPath, psaCodes } from "@/data/psa-codes";
import type { GeneralCodeResult } from "@/data/general-codes";
import { referenceDtcPath as generalCodePath, referenceSymptomPath as symptomUrl } from "@/lib/code-links";
import { diagnosticGroups, groupPath, groups } from "@/lib/catalog-sections";
import { jacS5Guides, jacS5Path, jacS5Summary } from "@/data/jac-s5";
import { normalizeText, parseDiagnosticQuery, symptomKeywords } from "@/lib/diagnostic-query";
import { algorithms as seedAlgorithms, checks, dtcs, symptoms, articles, cases, vehicles } from "@/platform/seed";
import { useWorkspace } from "@/platform/store";
import { Breadcrumbs } from "./breadcrumbs";
import { PsaBrandLogos } from "./psa-brand-logos";
import { PsaEntry } from "./psa-entry";
import { CopyCode } from "./copy-code";
import { DiagnosticSearchForm, SearchExamples } from "./diagnostic-search";
import { MediaFrame } from "./media-frame";
import type { Algorithm, AlgorithmGraph, AlgorithmNode } from "@/platform/models";
const url=(path:string,id:string)=>`${path}?id=${encodeURIComponent(id)}`;
const algUrl=(id:string)=>seedAlgorithms.some(item=>item.id===id)?`/algorithms/${encodeURIComponent(id)}/`:url('/algorithms/view/',id);
const checkUrl=(id:string)=>`/checks/${encodeURIComponent(id)}/`;
const caseUrl=(id:string)=>`/cases/${encodeURIComponent(id)}/`;
const articleUrl=(id:string)=>`/knowledge/${encodeURIComponent(id)}/`;
const algorithmSearchText=(a:Algorithm)=>`${a.title} ${a.summary} ${a.dtcIds.join(' ')} ${a.symptomIds.map(id=>symptoms.find(s=>s.id===id)?.title||id).join(' ')}`;
const statusText: Record<string,string>={published:'Опубликовано',draft:'Черновик',hidden:'Скрыто'};
const nodeNames: Record<string,string>={information:'Информация',action:'Действие',measurement:'Измерение',condition:'Условие',conclusion:'Заключение'};
// Traverse graph edges, never visual coordinates or insertion order. Branches remain distinct.
function orderedGraphNodes(graph: AlgorithmGraph): AlgorithmNode[] {
 const byId = new Map(graph.nodes.map(node => [node.id, node]));
 const visited = new Set<string>(); const queue = [graph.startNodeId]; const ordered: AlgorithmNode[] = [];
 while (queue.length) { const id = queue.shift()!; if (visited.has(id)) continue; visited.add(id); const node = byId.get(id); if (!node) continue; ordered.push(node); for (const edge of graph.edges) if (edge.source === id) queue.push(edge.target); }
 return ordered;
}
function DemoNotice({children}:{children?:React.ReactNode}) {return <div className="work-demo"><CircleAlert size={16}/><span>{children||"Учебный пример. Сверяйте с документацией автомобиля."}</span></div>}
function PageHead({eyebrow,title,description,action}:{eyebrow?:string;title:string;description?:string;action?:React.ReactNode}){return <div className="work-page-head"><div>{eyebrow?<div className="work-kicker">{eyebrow}</div>:null}<h1 className="work-heading">{title}</h1>{description?<p className="work-subtitle">{description}</p>:null}</div>{action}</div>}
function Trail({ label, href, parent, path }: { label: string; href?: string; parent?: string; path?: string }) {
  if (path) return <Breadcrumbs label={label} path={path} parent={href && parent ? { label: parent, href } : undefined} />;
  return (
    <nav className="work-breadcrumbs" aria-label="Хлебные крошки">
      <Link href="/">Главная</Link><span aria-hidden="true">/</span>
      {href && <><Link href={href}>{parent}</Link><span aria-hidden="true">/</span></>}
      <span aria-current="page">{label}</span>
    </nav>
  );
}
function Empty({children}:{children:React.ReactNode}){return <div className="work-empty work-panel">{children}</div>}
function SearchInput({value,onChange,placeholder}:{value:string;onChange:(v:string)=>void;placeholder:string}){return <label className="work-input-wrap"><Search size={18}/><input className="ym-disable-keys" value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}/></label>}
function AlgorithmCard({item}:{item:Algorithm}){const href=algUrl(item.id);return <Link className={href.startsWith("/algorithms/view/") ? "work-card ym-hide-content" : "work-card"} href={href}><div className="work-card-header"><span className="work-icon"><GitBranch size={19}/></span>{item.status !== "published" && <span className="work-chip">{statusText[item.status]}</span>}</div><h3>{item.title}</h3><p>{item.summary||'Описание ещё не добавлено.'}</p><div className="work-inline-list" style={{marginTop:15}}><span>{item.system}</span>{item.dtcIds.slice(0,2).map(id=><span key={id}>{id.toUpperCase()}</span>)}</div><div className="work-card-footer"><span>{item.authorName} · v{item.version}</span><ArrowUpRight size={16}/></div></Link>}
function pickById<T extends { id: string }>(items: T[], ids: string[]) {
  return ids.flatMap(id => {
    const item = items.find(entry => entry.id === id);
    return item ? [item] : [];
  });
}

const featuredPsa = ["P1351", "P0087", "P0420", "U1118"].flatMap(code => {
  const item = psaCodes.find(entry => entry.code === code);
  return item ? [item] : [];
});
const featuredCodes = pickById(dtcs, ["p0301", "p0171", "p0562", "p0335", "p0700", "u0100"]);
const primaryEntries = [
  { href: "/codes/", title: "Коды ошибок", detail: "Расшифровки OBD-II", icon: Activity },
  { href: "/symptoms/", title: "По симптомам", detail: "Если код неизвестен", icon: ListChecks },
  { href: "/dashboard/", title: "Индикаторы панели", detail: "Поиск по значку", icon: Gauge },
];
const materialEntries = [
  { href: "/algorithms/", title: "Алгоритмы", icon: GitBranch },
  { href: "/checks/", title: "Проверки", icon: Wrench },
  { href: "/knowledge/", title: "База знаний", icon: BookOpen },
  { href: "/cases/", title: "Практические случаи", icon: ClipboardList },
  { href: "/guides/", title: "Инструкции", icon: FileText },
];

export function Overview() {
  return (
    <div className="workspace home-page">
      <section className="home-intro">
        <div className="home-intro-copy">
          <h1>Справочник автомобильной диагностики: коды ошибок и симптомы</h1>
          <p>Найдите расшифровку кода и узнайте, с какой проверки начать.</p>
          <DiagnosticSearchForm />
          <SearchExamples />
        </div>
        <MediaFrame kind="scanner" className="home-media" source={{
          src: "/illustrations/obd-scanner.webp", alt: "Ручной OBD-II-сканер с кабелем на сиденье автомобиля", width: 960, height: 720,
        }} />
      </section>

      <nav className="home-entry-grid" aria-label="Разделы диагностики">
        {primaryEntries.map(({ href, title, detail, icon: Icon }) => (
          <Link className="home-entry" key={href} href={href}>
            <span className="entry-icon"><Icon size={24} aria-hidden="true" /></span>
            <span><strong>{title}</strong><small>{detail}</small></span>
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        ))}
      </nav>

      <section className="home-makes" aria-labelledby="home-brands">
        <div className="home-section-head">
          <h2 id="home-brands">Каталоги марок</h2>
          <Link className="home-more" href="/brands/">Все марки</Link>
        </div>
        <Link className="home-brand" href={psaCatalogPath}>
          <PsaBrandLogos className="home-brand-mark" />
          <span><strong>Peugeot и Citroën</strong><small>{psaCodes.length} кодов с расшифровкой и первичными проверками</small></span>
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
        <Link className="home-brand" href={jacS5Path}>
          <span className="work-icon jac-brand-mark" aria-hidden="true">JAC</span>
          <span><strong>JAC S5</strong><small>{jacS5Summary}</small></span>
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </section>

      <section className="home-panel" aria-labelledby="home-codes">
        <div className="home-section-head">
          <h2 id="home-codes">Коды для быстрого доступа</h2>
          <Link className="home-more" href="/codes/">Все коды</Link>
        </div>
        <div className="home-pair">
          {featuredCodes.map(item => (
            <Link className="home-code" key={item.id} href={generalCodePath(item.id)}>
              <b>{item.code}</b><span>{item.title}</span>
            </Link>
          ))}
          {featuredPsa.map(item => (
            <Link className="home-code" key={item.code} href={`${psaCatalogPath}${item.code.toLowerCase()}/`}>
              <b>{item.code}</b><span>{item.subject} <small>Peugeot и Citroën</small></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-resources" aria-labelledby="home-materials">
        <h2 id="home-materials">Материалы</h2>
        <div className="home-resource-list">
          {materialEntries.map(({href, title, icon: Icon}) => (
            <Link className="work-button-secondary" key={href} href={href}><Icon size={18} aria-hidden="true" />{title}</Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export function AlgorithmsPage(){const {algorithms,user}=useWorkspace();const [q,setQ]=useState('');const [system,setSystem]=useState('Все системы');const publicItems=algorithms.filter(a=>a.status==='published');const systems=Array.from(new Set(publicItems.map(a=>a.system)));const filtered=publicItems.filter(a=>(system==='Все системы'||a.system===system)&&algorithmSearchText(a).toLowerCase().includes(q.toLowerCase().trim()));return <div className="workspace"><Breadcrumbs label="Алгоритмы" path="/algorithms/" /><PageHead title="Алгоритмы" action={user ? <Link className="work-button" href="/editor/"><Plus size={16}/> Новый алгоритм</Link> : undefined}/><div className="work-toolbar"><SearchInput value={q} onChange={setQ} placeholder="Название, код или симптом"/><select className="work-select" aria-label="Система" value={system} onChange={e=>setSystem(e.target.value)}><option>Все системы</option>{systems.map(x=><option key={x}>{x}</option>)}</select></div><div className="work-section-head"><p>МАТЕРИАЛОВ: {filtered.length}</p></div>{filtered.length?<div className="work-grid">{filtered.map(a=><AlgorithmCard key={a.id} item={a}/>)}</div>:<Empty>Подходящих алгоритмов пока нет. Измените запрос или фильтр.</Empty>}</div>}
export function AlgorithmPage(){const id=useSearchParams().get('id')||'';return <AlgorithmDetail id={id}/>;}
export function AlgorithmDetail({ id }: { id: string }) {
  const { algorithms, user, role, ready, copyAlgorithm, hideAlgorithm } = useWorkspace();
  const router = useRouter();
  const [history, setHistory] = useState<string[]>([]);
  const [showDiagram, setShowDiagram] = useState(false);
  const [message, setMessage] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const shouldFocusStep = useRef(false);
  const item = algorithms.find(algorithm => algorithm.id === id);
  const currentId = history.at(-1) ?? item?.graph.startNodeId;

  useEffect(() => {
    if (shouldFocusStep.current) {
      heading.current?.focus();
      shouldFocusStep.current = false;
    }
  }, [history]);

  if (!ready && !seedAlgorithms.some(algorithm => algorithm.id === id)) {
    return <div className="workspace"><Empty>Загружаем рабочее пространство…</Empty></div>;
  }
  if (!item || (item.status !== "published" && item.authorId !== user?.id && role !== "admin")) {
    return <div className="workspace"><Trail label="Алгоритм" href="/algorithms/" parent="Алгоритмы" /><Empty>Алгоритм не найден или не опубликован. <Link className="work-text-link" href="/algorithms/">Открыть каталог</Link></Empty></div>;
  }

  const graph = item.graph;
  const nodesById = new Map(graph.nodes.map(node => [node.id, node]));
  const current = currentId ? nodesById.get(currentId) : undefined;
  const exits = graph.edges.filter(edge => edge.source === currentId && nodesById.has(edge.target));
  const linkedCheck = checks.find(check => check.id === current?.checkId);
  const linkedDtc = pickById(dtcs, item.dtcIds);
  const linkedCases = pickById(cases, item.caseIds);
  const linkedChecks = pickById(checks, [...new Set(graph.nodes.flatMap(node => node.checkId ? [node.checkId] : []))]);
  const hasRelated = linkedDtc.length + linkedCases.length + linkedChecks.length > 0;
  const graphNodes = graph.nodes.map(node => ({
    id: node.id, position: node.position, data: { label: node.title },
    style: { border: "1px solid var(--line)", background: node.id === graph.startNodeId ? "var(--accent-soft)" : "var(--surface)", color: "var(--fg)", borderRadius: 8, padding: 8, fontSize: 13, width: 180 },
  }));
  const graphEdges = graph.edges.map(edge => ({ id: edge.id, source: edge.source, target: edge.target, label: edge.condition?.label, animated: false }));

  function advance(target: string) {
    shouldFocusStep.current = true;
    setHistory(path => [...path, target]);
  }

  function goBack() {
    shouldFocusStep.current = true;
    setHistory(path => path.slice(0, -1));
  }

  function doCopy() {
    if (!user) {
      router.push("/settings/");
      return;
    }
    const copy = copyAlgorithm(id);
    if (copy) router.push(url("/editor/", copy.id));
    else setMessage("Не удалось создать копию. Проверьте локальное хранилище.");
  }

  return (
    <div className="workspace algorithm-page">
      <Trail label={item.title} href="/algorithms/" parent="Алгоритмы" path={seedAlgorithms.some(rule => rule.id === id) ? algUrl(id) : undefined} />
      <PageHead eyebrow={item.system} title={item.title} description={item.summary}
        action={item.status !== "published" ? <span className="work-chip">{statusText[item.status]}</span> : undefined} />
      <div className="work-controls algorithm-actions">
        <a className="work-button" href="#reading" onClick={() => requestAnimationFrame(() => heading.current?.focus())}>Читать шаги</a>
        <a className="work-button-secondary" href="#diagram" onClick={() => setShowDiagram(true)}>Схема маршрута</a>
      </div>

      <div className="work-split reference-layout">
        <div>
          <section className="work-block work-panel algorithm-reader" id="reading" aria-labelledby="reader-title">
            <h2 id="reader-title">Чтение шагов</h2>
            {current ? <div className="reader-current">
              <p className="reference-label">{nodeNames[current.type]}</p>
              <h3 ref={heading} tabIndex={-1}>{current.title}</h3>
              <p>{current.text || "Описание не добавлено."}</p>
              {linkedCheck && <Link className="work-text-link" href={checkUrl(linkedCheck.id)}>{linkedCheck.title}</Link>}
              <div className="work-controls">
                {exits.map(edge => <button type="button" className={exits.length === 1 ? "work-button" : "work-button-secondary"} key={edge.id}
                  onClick={() => advance(edge.target)}>{edge.condition?.label || nodesById.get(edge.target)?.title}</button>)}
                {history.length > 0 && <button type="button" className="work-button-secondary" onClick={goBack}><ArrowLeft size={16} aria-hidden="true" />Предыдущий шаг</button>}
                {exits.length === 0 && history.length > 0 && <button type="button" className="work-button-secondary" onClick={() => {
                  shouldFocusStep.current = true;
                  setHistory([]);
                }}>К первому шагу</button>}
              </div>
            </div> : <p>В этом алгоритме не указан начальный шаг.</p>}
          </section>

          <details className="work-panel work-block diagram-panel" id="diagram" open={showDiagram} onToggle={event => setShowDiagram(event.currentTarget.open)}>
            <summary>Схема маршрута</summary>
            {showDiagram && <div className="graph-preview"><ReactFlow nodes={graphNodes} edges={graphEdges} fitView
              nodesDraggable={false} nodesConnectable={false} elementsSelectable={false} panOnScroll={false}
              zoomOnScroll={false} zoomOnDoubleClick={false}><Background /><Controls showInteractive={false} /></ReactFlow></div>}
          </details>
          <details className="work-panel work-block diagram-panel">
            <summary>Все шаги и переходы</summary>
            {orderedGraphNodes(graph).map(node => <div className="reader-step" key={node.id}>
              <div>
                <span className="reference-label">{nodeNames[node.type]}</span>
                <h3>{node.title}</h3><p>{node.text || "Описание не добавлено."}</p>
                {graph.edges.filter(edge => edge.source === node.id).map(edge => <p key={edge.id}><strong>{edge.condition?.label || "Далее"}</strong> · {nodesById.get(edge.target)?.title || "Шаг не найден"}</p>)}
                {linkedChecks.some(check => check.id === node.checkId) && node.checkId && <Link className="work-text-link" href={checkUrl(node.checkId)}>Связанная проверка</Link>}
              </div>
            </div>)}
          </details>
        </div>

        <aside>
          <section className="work-block work-panel algorithm-meta">
            <h2>Применимость</h2>
            <p>{item.applicability.join(" · ") || "Не указана"}</p>
            <p>{item.authorName} · версия {item.version}</p>
            {item.entryConditions.length > 0 && <><h3>Входные условия</h3><ul>{item.entryConditions.map(condition => <li key={condition}>{condition}</li>)}</ul></>}
            {item.tools.length > 0 && <><h3>Инструменты</h3><ul>{item.tools.map(tool => <li key={tool}>{tool}</li>)}</ul></>}
          </section>
          {hasRelated && <section className="work-block work-panel">
            <h2>Связанные материалы</h2>
            <div className="related-links">
              {linkedDtc.map(code => <Link key={code.id} href={generalCodePath(code.id)}><code>{code.code}</code></Link>)}
              {linkedChecks.map(check => <Link key={check.id} href={checkUrl(check.id)}>{check.title}</Link>)}
              {linkedCases.map(example => <Link key={example.id} href={caseUrl(example.id)}>{example.title}</Link>)}
            </div>
          </section>}
          <div className="algorithm-editor-actions">
            <button type="button" className="work-button-secondary" onClick={doCopy} disabled={!ready}><Copy size={16} aria-hidden="true" />Копировать к себе</button>
            {item.status === "draft" && item.authorId === user?.id && <Link className="work-button-secondary" href={url("/editor/", item.id)}>Открыть в редакторе</Link>}
            {role === "admin" && item.status === "published" && <button type="button" className="work-button-secondary" onClick={() => {
              const result = hideAlgorithm(id);
              setMessage(result.ok ? "Материал скрыт в этом браузере." : result.errors.join(" "));
            }}>Скрыть материал</button>}
          </div>
          {message && <div className="work-inline-alert" role="status">{message}</div>}
        </aside>
      </div>
    </div>
  );
}
export function ChecksPage(){const [q,setQ]=useState('');const [system,setSystem]=useState('Все системы');const systems=Array.from(new Set(checks.map(x=>x.system)));const items=checks.filter(x=>(system==='Все системы'||x.system===system)&&`${x.title} ${x.goal}`.toLowerCase().includes(q.toLowerCase().trim()));return <div className="workspace"><Breadcrumbs label="Проверки" path="/checks/" /><PageHead title="Проверки"/><div className="work-toolbar"><SearchInput value={q} onChange={setQ} placeholder="Найти проверку"/><select className="work-select" aria-label="Система" value={system} onChange={e=>setSystem(e.target.value)}><option>Все системы</option>{systems.map(s=><option key={s}>{s}</option>)}</select></div>{items.length?<div className="work-grid">{items.map(c=><Link key={c.id} className="work-card" href={checkUrl(c.id)}><div className="work-card-header"><span className="work-icon"><Wrench size={19}/></span><span className="work-chip">{c.system}</span></div><h3>{c.title}</h3><p>{c.goal}</p><div className="work-card-footer"><span>{c.tools.length} инструмента / материала</span><ArrowUpRight size={16}/></div></Link>)}</div>:<Empty>Проверок по запросу нет.</Empty>}</div>}
export function CheckPage(){const id=useSearchParams().get('id')||'';return <CheckDetail id={id}/>;}
export function CheckDetail({ id }: { id: string }) {
  const { algorithms } = useWorkspace();
  const item = checks.find(check => check.id === id);
  if (!item) return <div className="workspace"><Empty>Проверка не найдена. <Link className="work-text-link" href="/checks/">К каталогу</Link></Empty></div>;
  const related = algorithms.filter(algorithm => item.algorithmIds.includes(algorithm.id) && algorithm.status === "published");

  return (
    <div className="workspace">
      <Trail label={item.title} href="/checks/" parent="Проверки" path={checkUrl(id)} />
      <PageHead eyebrow={item.system} title={item.title} description={item.goal} />
      <div className="work-split reference-layout">
        <article>
          <section className="work-block work-panel">
            <h2>Как проводить</h2>
            {item.warning && <div className="safety-notice"><ShieldAlert size={20} aria-hidden="true" /><span><strong>Безопасность. </strong>{item.warning}</span></div>}
            <ol>{item.steps.map(step => <li key={step}>{step}</li>)}</ol>
          </section>
          <section className="work-block work-panel">
            <h2>Что зафиксировать</h2><ul>{item.inputs.map(input => <li key={input}>{input}</li>)}</ul>
            <hr className="work-divider" />
            <h2>Как читать результат</h2><ul>{item.interpretation.map(text => <li key={text}>{text}</li>)}</ul>
          </section>
        </article>
        <aside>
          <MediaFrame kind="check" className="material-frame" />
          <section className="work-block work-panel">
            <h2>Инструменты</h2><ul>{item.tools.map(tool => <li key={tool}>{tool}</li>)}</ul>
            <p>Допуски и точные условия уточняйте в документации автомобиля.</p>
          </section>
          {related.length > 0 && <section className="work-block work-panel">
            <h2>Связанные алгоритмы</h2>
            <div className="related-links">{related.map(algorithm => <Link key={algorithm.id} href={algUrl(algorithm.id)}>{algorithm.title}</Link>)}</div>
          </section>}
        </aside>
      </div>
    </div>
  );
}
export function CodesHub({ generalCodes, total }: { generalCodes: GeneralCodeResult[]; total: number }) {
  const [query, setQuery] = useState("");
  const [system, setSystem] = useState("");
  const systems = [...new Set(generalCodes.map(item => item.system))].sort((a, b) => a.localeCompare(b, "ru"));
  const terms = parseDiagnosticQuery(query).text.split(" ").filter(word => word && !["код", "ошибка", "dtc"].includes(word));
  const items = generalCodes.filter(item => {
    const text = normalizeText([item.code, item.title, item.summary, item.titleEn].join(" "));
    return (!system || item.system === system) && terms.every(term => text.includes(term));
  });

  return (
    <div className="workspace">
      <Breadcrumbs label="Коды ошибок" path="/codes/" />
      <PageHead title="Коды ошибок OBD-II" description="Выберите группу P, B, C или U, откройте нужную марку или введите код со сканера." action={<Link className="work-button-secondary" href="/brands/">Коды по маркам</Link>} />
      <PsaEntry note="Марочные расшифровки и первичные проверки" />
      <nav className="work-inline-list dtc-category-links" aria-label="Группы кодов">
        {groups.map(group => <Link href={groupPath(group)} key={group}>{diagnosticGroups[group].title} · {diagnosticGroups[group].system}</Link>)}
        <Link href="/codes/sources/">Заводские таблицы</Link>
      </nav>
      <div className="work-toolbar">
        <SearchInput value={query} onChange={setQuery} placeholder="Поиск по коду или описанию" />
        <select className="work-select" aria-label="Система" value={system} onChange={event => setSystem(event.target.value)}>
          <option value="">Все системы</option>
          {systems.map(name => <option key={name}>{name}</option>)}
        </select>
        {(query || system) && <button className="work-button-secondary" type="button" onClick={() => { setQuery(""); setSystem(""); }}>Сбросить фильтры</button>}
      </div>
      <p className="result-count" role="status">{total > generalCodes.length ? `В подборке: ${items.length}` : `Найдено: ${items.length}`}</p>
      {items.length ? <ul className="diagnostic-results">{items.map(item => (
        <li key={item.href}><Link href={item.href}>
          <span className="result-mark"><code className="code-badge">{item.code}</code></span>
          <span className="result-copy"><small>{item.system}</small><strong>{item.title}</strong><span>{item.summary}</span></span>
          <ArrowRight size={17} aria-hidden="true" />
        </Link></li>
      ))}</ul> : <Empty>Коды не найдены. Проверьте написание или сбросьте фильтры.</Empty>}
      {(query || total > generalCodes.length) && <Link className="work-button-secondary" href={`/search/?${new URLSearchParams({ q: query })}`}>Искать по всем материалам</Link>}
    </div>
  );
}
export function SymptomsHub() {
  const [query, setQuery] = useState("");
  const terms = normalizeText(query).split(" ").filter(Boolean);
  const items = symptoms.filter(item => {
    const searchText = normalizeText([item.title, item.summary, item.system, symptomKeywords(item.id)].join(" "));
    return terms.every(term => searchText.includes(term));
  });
  return (
    <div className="workspace">
      <Breadcrumbs label="Симптомы" path="/symptoms/" /><PageHead title="Неисправности автомобиля по симптомам: причины и диагностика" description="Выберите знакомый признак, чтобы открыть связанные проверки." />
      <div className="work-toolbar"><SearchInput value={query} onChange={setQuery} placeholder="Найти симптом" /></div>
      {items.length ? <div className="work-grid">{items.map(item => (
        <Link key={item.id} href={symptomUrl(item.id)} className="work-card">
          <div className="work-card-header"><span className="work-icon"><ListChecks size={20} aria-hidden="true" /></span><span className="work-chip">{item.system}</span></div>
          <h3>{item.title}</h3>
          <p>{item.summary}</p>
        </Link>
      ))}</div> : <Empty>Симптом не найден. Попробуйте изменить запрос.</Empty>}
    </div>
  );
}
export function ReferencePage(){const id=useSearchParams().get('id')||'';return <ReferenceDetail id={id}/>;}

export function RelatedCodeAlgorithms({ id }: { id: string }) {
  const { algorithms } = useWorkspace();
  const dtc = dtcs.find(entry => entry.id === id);
  if (!dtc) return null;
  const related = algorithms.filter(algorithm => algorithm.status === "published" &&
    (dtc.algorithmIds.includes(algorithm.id) || algorithm.dtcIds.includes(id)));
  if (!related.length) return null;
  return <section className="work-block work-panel">
    <h2>Алгоритмы</h2>
    <div className="related-links">{related.map(algorithm =>
      <Link key={algorithm.id} href={algUrl(algorithm.id)}>{algorithm.title}<ArrowRight size={16} aria-hidden="true" /></Link>,
    )}</div>
  </section>;
}

export function ReferenceDetail({ id: param, codeLinks = [] }: { id: string; codeLinks?: { href: string; label: string }[] }) {
  const [kind, id] = param.split(":");
  const dtc = kind === "dtc" ? dtcs.find(entry => entry.id === id) : undefined;
  const symptom = kind === "symptom" ? symptoms.find(entry => entry.id === id) : undefined;
  const item = dtc ?? symptom;
  const { algorithms } = useWorkspace();

  if (!item) return <div className="workspace"><Empty>Материал не найден. <Link className="work-text-link" href="/codes/">Открыть справочник</Link></Empty></div>;

  const related = algorithms.filter(algorithm => algorithm.status === "published" &&
    (item.algorithmIds.includes(algorithm.id) || (dtc ? algorithm.dtcIds.includes(id) : algorithm.symptomIds.includes(id))));
  const relatedChecks = pickById(checks, dtc?.checkIds ?? ["codes"]);
  const relatedCodes = symptom ? pickById(dtcs, symptom.dtcIds) : [];
  const relatedSymptoms = dtc ? pickById(symptoms, dtc.symptomIds) : [];
  const parent = dtc ? { href: "/codes/", title: "Коды ошибок" } : { href: "/symptoms/", title: "Симптомы" };
  const hasLegacy = dtc && ["p0300", "p0171"].includes(dtc.id);

  return (
    <div className="workspace reference-page">
      <Trail label={dtc?.code ?? item.title} href={parent.href} parent={parent.title} path={dtc ? generalCodePath(id) : symptomUrl(id)} />
      <header className="reference-head">
        <div>
          <div className="reference-label">{dtc ? "Общая расшифровка" : "Симптом"} · {item.system}</div>
          <h1 className="work-heading">{dtc && <><code>{dtc.code}</code>{" "}</>}{item.title}</h1>
          <p className="work-subtitle">{item.summary}</p>
          {dtc && <p className="reference-applicability">Применимость и полный текст ошибки уточняйте по документации автомобиля.</p>}
        </div>
        {dtc && <CopyCode code={dtc.code} />}
      </header>

      <div className="work-split reference-layout">
        <article>
          <section className="work-block work-panel">
            <h2>С чего начать</h2>
            <p>{dtc
              ? "Сохраните все коды, их статус и стоп-кадр — данные о состоянии автомобиля в момент ошибки."
              : "Запишите, когда проявляется симптом, и сохраните коды, если они уже считаны."}</p>
            {related[0] && <Link className="work-button" href={`${algUrl(related[0].id)}#reading`}>Открыть порядок проверки</Link>}
            {!related.length && relatedChecks[0] && <Link className="work-button-secondary" href={checkUrl(relatedChecks[0].id)}>Открыть проверку</Link>}
            {symptom?.id === "no-start" && <div className="related-links">
              <Link href={jacS5Guides["no-start"].path}>{jacS5Guides["no-start"].title}<ArrowRight size={16} aria-hidden="true" /></Link>
            </div>}
          </section>

          {!!relatedCodes.length && <section className="work-block work-panel">
            <h2>Связанные коды</h2>
            <p>Эти коды могут относиться к симптому. Сопоставьте их с тем, что показал ваш сканер.</p>
            <div className="related-links">{relatedCodes.map(code => <Link key={code.id} href={generalCodePath(code.id)}>
              <span><code>{code.code}</code> · {code.title}</span><ArrowRight size={16} aria-hidden="true" />
            </Link>)}</div>
          </section>}

          {!!related.length && <section className="work-block work-panel">
            <h2>Алгоритмы</h2>
            <div className="related-links">{related.map(algorithm => <Link key={algorithm.id} href={algUrl(algorithm.id)}>{algorithm.title}<ArrowRight size={16} aria-hidden="true" /></Link>)}</div>
          </section>}
        </article>
        <aside>
          {codeLinks.length > 0 && <section className="work-block work-panel">
            <h2>По маркам и системам</h2>
            <div className="related-links">{codeLinks.map(link => <Link key={link.href} href={link.href}>{link.label}<ArrowRight size={16} aria-hidden="true" /></Link>)}</div>
          </section>}
          {!!relatedSymptoms.length && <section className="work-block work-panel">
            <h2>Связанные симптомы</h2>
            <div className="related-links">{relatedSymptoms.map(entry => <Link key={entry.id} href={symptomUrl(entry.id)}>{entry.title}</Link>)}</div>
          </section>}
          {!!relatedChecks.length && <section className="work-block work-panel">
            <h2>Связанные проверки</h2>
            <div className="related-links">{relatedChecks.map(check => <Link key={check.id} href={checkUrl(check.id)}>{check.title}</Link>)}</div>
          </section>}
          {hasLegacy && <Link className="work-text-link" href={`/codes/${dtc.id}/`}>Исходный справочный материал</Link>}
        </aside>
      </div>
    </div>
  );
}
export function KnowledgePage(){const [q,setQ]=useState('');const items=articles.filter(a=>`${a.title} ${a.summary} ${a.tags.join(' ')}`.toLowerCase().includes(q.toLowerCase().trim()));return <div className="workspace"><Breadcrumbs label="База знаний" path="/knowledge/" /><PageHead title="База знаний"/><div className="work-toolbar"><SearchInput value={q} onChange={setQ} placeholder="Поиск по статьям и тегам"/></div>{items.length?<div className="work-grid">{items.map(a=><Link href={articleUrl(a.id)} key={a.id} className="work-card"><div className="work-card-header"><span className="work-icon"><BookOpen size={19}/></span></div><h3>{a.title}</h3><p>{a.summary}</p><div className="work-inline-list" style={{marginTop:15}}>{a.tags.map(t=><span key={t}>{t}</span>)}</div><div className="work-card-footer"><ArrowUpRight size={16}/></div></Link>)}</div>:<Empty>Статей по запросу нет.</Empty>}</div>}
export function ArticlePage(){const id=useSearchParams().get('id')||'';return <ArticleDetail id={id}/>;}
export function ArticleDetail({id}:{id:string}){const {algorithms}=useWorkspace();const a=articles.find(x=>x.id===id);if(!a)return <div className="workspace"><Empty>Статья не найдена.</Empty></div>;return <div className="workspace"><Trail label={a.title} href="/knowledge/" parent="База знаний" path={articleUrl(id)}/><PageHead eyebrow="БАЗА ЗНАНИЙ" title={a.title} description={a.summary}/><div className="work-split"><div className="work-block work-panel">{a.body.map(p=><p key={p}>{p}</p>)}<div className="work-inline-list">{a.tags.map(t=><span key={t}>{t}</span>)}</div></div><aside className="work-block work-panel"><h2>Связанные материалы</h2><div className="related-links">{a.checkIds.map(x=>{const c=checks.find(v=>v.id===x);return c?<Link key={x} href={checkUrl(x)}>{c.title}<ArrowRight size={14}/></Link>:null})}{a.algorithmIds.map(x=>{const v=algorithms.find(z=>z.id===x&&z.status==='published');return v?<Link key={x} href={algUrl(x)}>{v.title}<ArrowRight size={14}/></Link>:null})}</div></aside></div></div>}
export function CasesPage(){return <div className="workspace"><Breadcrumbs label="Практические случаи" path="/cases/" /><PageHead title="Учебные случаи диагностики" description="Вымышленные ситуации для разбора последовательности проверок."/><div className="work-grid">{cases.map(c=>{const v=vehicles.find(x=>x.id===c.vehicleId);return <Link href={caseUrl(c.id)} key={c.id} className="work-card"><div className="work-card-header"><span className="work-icon"><ClipboardList size={19}/></span></div><h3>{c.title}</h3><p>{c.story[0]}</p><div className="work-card-footer"><span>{v?`${v.make} ${v.model}`:'Автомобиль не указан'}</span><ArrowUpRight size={16}/></div></Link>})}</div></div>}
export function CasePage(){const id=useSearchParams().get('id')||'';return <CaseDetail id={id}/>;}
export function CaseDetail({id}:{id:string}){const {algorithms}=useWorkspace();const c=cases.find(x=>x.id===id);if(!c)return <div className="workspace"><Empty>Кейс не найден.</Empty></div>;const v=vehicles.find(x=>x.id===c.vehicleId);return <div className="workspace"><Trail label={c.title} href="/cases/" parent="Практические случаи" path={caseUrl(id)}/><PageHead title={c.title}/><div className="work-split"><div><div className="work-block work-panel"><h2>Исходные данные</h2><p><b>Автомобиль:</b> {v?`${v.make} ${v.model}; ${v.generation}; ${v.engine}; ${v.transmission}`:'Не добавлен'}</p><p><b>VIN:</b> не добавлен</p><div className="work-inline-list">{c.symptomIds.map(x=>{const s=symptoms.find(v=>v.id===x);return s?<Link key={x} href={symptomUrl(x)}>{s.title}</Link>:null})}{c.dtcIds.map(x=><Link href={generalCodePath(x)} key={x}>{x.toUpperCase()}</Link>)}</div></div><div className="work-block work-panel"><h2>Что проверяли</h2>{c.story.map(p=><p key={p}>{p}</p>)}<hr className="work-divider"/><h2>Чем закончился пример</h2><p>{c.outcome}</p></div></div><aside className="work-block work-panel"><h2>Материалы по теме</h2><div className="related-links">{c.checkIds.map(x=>{const v=checks.find(z=>z.id===x);return v?<Link key={x} href={checkUrl(x)}>{v.title}<ArrowRight size={14}/></Link>:null})}{c.algorithmIds.map(x=>{const v=algorithms.find(z=>z.id===x&&z.status==='published');return v?<Link key={x} href={algUrl(x)}>{v.title}<ArrowRight size={14}/></Link>:null})}</div></aside></div></div>}
export function DiagnosisPage(){return <div className="workspace"><PageHead title="Диагностика"/><div className="work-block work-panel" style={{maxWidth:650}}><h2>Диагностические сессии пока недоступны</h2><p>В справочнике доступны учебные маршруты. Запись измерений и результатов пока не поддерживается.</p><Link className="work-button" href="/algorithms/">Открыть алгоритмы <ArrowRight size={15} aria-hidden="true"/></Link></div></div>}
export function SettingsPage(){const {ready,user,signIn,signOut,storageError}=useWorkspace();const [message,setMessage]=useState('');function setRole(role:'user'|'admin'){const r=signIn(role);setMessage(r.ok?'Демо-режим включён в этом браузере.':r.errors.join(' '))}return <div className="workspace"><PageHead title="Настройки"/><DemoNotice>Это не аккаунт. Данные остаются в этом браузере.</DemoNotice>{storageError&&<div className="work-inline-alert" role="alert">{storageError}</div>}<div className="work-split"><div><section className="work-block work-panel"><h2>Демо-профиль</h2><p>{ready&&user?`Сейчас: ${user.name}. Роль: ${user.role==='admin'?'администратор':'пользователь'}.`:'Войдите, чтобы сохранять черновики в этом браузере.'}</p><div className="work-controls"><button className="work-button" disabled={!ready} onClick={()=>setRole('user')}>Войти как диагност</button><button className="work-button-secondary" disabled={!ready} onClick={()=>setRole('admin')}>Войти как администратор</button>{user&&<button className="work-button-secondary" onClick={()=>{const r=signOut();setMessage(r.ok?'Вы вышли. Локальные данные сохранены.':r.errors.join(' '))}}>Выйти</button>}</div>{message&&<p role="status">{message}</p>}</section><section className="work-block work-panel"><h2>Оформление</h2><p>Светлая тема.</p><span className="work-chip green">Светлая тема</span></section></div><aside className="work-block work-panel"><span className="work-icon"><ShieldAlert size={19}/></span><h2 style={{marginTop:16}}>О демо-режиме</h2><p>Роль не ограничивает доступ. Публикация остаётся в этом браузере.</p></aside></div></div>}
