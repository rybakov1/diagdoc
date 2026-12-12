import type { ContentItem, ContentSection } from "@/data/demo-content";
import type { DiagnosticAdvice } from "@/data/code-guides/shared";

export function ContentAdvice({ advice }: { advice: DiagnosticAdvice }) {
  return <>
    <section id="causes" className="work-panel work-block">
      <h2>Основные причины неисправности</h2>
      <ul>{advice.causes.map(cause => <li key={cause}>{cause}</li>)}</ul>
    </section>
    <section id="driving" className="work-panel work-block">
      <h2>Можно ли продолжать движение</h2>
      <p>{advice.driving}</p>
    </section>
  </>;
}

export function ContentSectionBody({ entry }: { entry: ContentSection }) {
  return <>
    {entry.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
    {entry.list && <ul>{entry.list.map(point => <li key={point}>{point}</li>)}</ul>}
    {entry.table && <div className="content-table" role="region" aria-label={entry.heading} tabIndex={0}>
      <table>
        <thead><tr>{entry.table.columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead>
        <tbody>{entry.table.rows.map(row => <tr key={row.join("|")}>{row.map((cell, index) => index === 0
          ? <th scope="row" key={index}>{cell}</th>
          : <td key={index}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>}
  </>;
}

export function ContentFaq({ entries }: { entries: ContentItem["faq"] }) {
  if (!entries?.length) return null;

  return <section className="work-panel work-block content-faq" id="faq">
    <h2>Частые вопросы</h2>
    {entries.map(entry => <details key={entry.question}>
      <summary>{entry.question}</summary>
      <p>{entry.answer}</p>
    </details>)}
  </section>;
}
