import { SCOPE_LABEL, type Insight } from '../core/insights'
import { usePaged } from '../hooks/usePaged'
import { useStore } from '../state'
import { TONE_ICON } from './labels'

/** Versão compacta: uma linha por alerta, para a visão geral. */
export function InsightList({ insights }: { insights: Insight[] }) {
  const { openDrill } = useStore()
  const { items, pager } = usePaged(insights, 5)
  return (
    <>
      <ul className="insight-list">
        {items.map(i => (
          <li key={i.rule + i.title}>
            <span className={`ic ic-${i.tone}`}>{TONE_ICON[i.tone]}</span>
            <div className="grow">
              <strong>{i.title}</strong>
              <span className="muted small">{i.rows.map(r => `${r.squad} ${r.value}`).join(' · ')}</span>
            </div>
            <span className="chip mono">{SCOPE_LABEL[i.scope]}</span>
            {i.drill
              ? <button className="link mono" onClick={() => openDrill(i.drill!)}>ver ↗</button>
              : <span className="link-spacer" />}
          </li>
        ))}
      </ul>
      {pager}
    </>
  )
}

