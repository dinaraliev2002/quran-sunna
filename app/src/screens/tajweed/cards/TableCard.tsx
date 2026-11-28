import type { TjCard } from '../../../types/tajweed'
import { InlineB, isBare, TjArabic, Inline, yaCls } from '../TjText'

/** Таблица-сводка (места выхода, свойства букв): столбцы из `ar` — арабский текст */
export function TableCard({ card }: { card: Extract<TjCard, { t: 'table' }> }) {
  const ar = new Set(card.ar ?? [])
  return (
    <div className="tj-card">
      {card.title && <h2><span><Inline text={card.title} /></span></h2>}
      <div className="tj-table-wrap">
        <table className={'tj-table' + (card.naskh ? ' naskh' : '')}>
          <thead><tr>{card.head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
          <tbody>
            {card.rows.map((r, i) => (
              <tr key={i}>{r.map((c, k) => ar.has(k) ? <td key={k} className={'ar' + (isBare(c) ? ' bare' : '') + yaCls(c)} dir="rtl">{isBare(c) ? c : <TjArabic text={c} plain />}</td> : <td key={k}><InlineB text={c} /></td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      {card.note && <div className="tj-src"><InlineB text={card.note} /></div>}
    </div>
  )
}
