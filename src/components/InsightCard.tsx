import { SCOPE_LABEL, type Insight } from '../core/insights'
import { usePaged } from '../hooks/usePaged'
import { useStore } from '../state'
import { TONE_ICON } from './labels'

export function InsightCard({ insight }: { insight: Insight }) {
  const { openDrill } = useStore()
  const { items: rows, pager } = usePaged(insight.rows)
  return (
    <article className={`insight tone-border-${insight.tone}`}>
      <header>
        <span className={`ic ic-${insight.tone}`}>{TONE_ICON[insight.tone]}</span>
        <h3>{insight.title}</h3>
        <span className="chip mono">{SCOPE_LABEL[insight.scope]}</span>
      </header>
      <ul>
        {rows.map((r, k) => (
          <li key={k}><strong>{r.squad}</strong><span>{r.value}</span><span className="muted">{r.note}</span></li>
        ))}
      </ul>
      {pager}
      {insight.action && <p className="action">→ {insight.action}</p>}
      {insight.drill && (
        <button className="link mono" onClick={() => openDrill(insight.drill!)}>Ver itens ↗</button>
      )}
    </article>
  )
}

