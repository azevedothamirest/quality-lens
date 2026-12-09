import type { ReactNode } from 'react'
import { SCOPE_LABEL, type Insight } from '../core/insights'
import { scoreBand } from '../core/metrics'
import { monthLabel } from '../core/period'
import type { Issue, Priority, Stage } from '../core/types'
import { useStore } from '../store'
import { usePaged } from './pager'

export const chartColors = { lilac: '#a78bfa', green: '#22d760', warn: '#fbbf24', danger: '#f87171', muted: '#9b9b9b' }
export const tooltipStyle = { background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--fg)' }

export function Card({ title, span = 12, children, right }: { title?: string; span?: number; children: ReactNode; right?: ReactNode }) {
  return (
    <section className={`card span-${span}`}>
      {(title || right) && (
        <div className="card-head">
          {title && <h2 className="mono">{title}</h2>}
          {right}
        </div>
      )}
      {children}
    </section>
  )
}

export function Kpi({ label, value, unit, sub, tone }: { label: string; value: ReactNode; unit?: string; sub?: ReactNode; tone?: 'ok' | 'warn' | 'crit' | 'na' }) {
  return (
    <section className="card span-3">
      <h2 className="mono">{label}</h2>
      <div className={`kpi tone-${tone ?? 'none'}`}>{value}{unit && <small>{unit}</small>}</div>
      {sub && <div className="sub">{sub}</div>}
    </section>
  )
}

export function ScoreBadge({ score }: { score: number | null }) {
  const b = scoreBand(score)
  return <span className={`badge bg-${b.tone}`} title={b.label}>{score ?? 'n/d'}</span>
}

const STAGE: Record<Stage, string> = { backlog: 'A fazer', dev: 'Em desenvolvimento', test: 'Em teste', done: 'Concluído', cancelled: 'Cancelado' }
const PRIO: Record<Priority, string> = { highest: 'Crítica', high: 'Alta', medium: 'Média', low: 'Baixa', lowest: 'Mínima' }
const KIND = { delivery: 'Entrega', internalBug: 'Bug interno', externalBug: 'Bug externo', ignored: '' }

export function IssueTable({ issues, showKind, empty = 'Nada por aqui.' }: { issues: Issue[]; showKind?: boolean; empty?: string }) {
  const { settings } = useStore()
  const { items, pager } = usePaged(issues)
  if (!issues.length) return <p className="muted">{empty}</p>
  return (
    <>
    <div className="table-wrap">
      <table>
        <thead className="mono">
          <tr>
            <th>Chave</th><th>Título</th><th>Time</th>{showKind && <th>Tipo</th>}<th>Etapa</th><th>Prioridade</th><th>Origem</th><th>Mês</th>
          </tr>
        </thead>
        <tbody>
          {items.map(i => (
            <tr key={i.key}>
              <td className="mono-cell">{i.key}</td>
              <td>{i.title}</td>
              <td>{settings.squads[i.squad] ?? i.squad}</td>
              {showKind && <td>{KIND[i.kind]}</td>}
              <td><span className={`stage st-${i.stage}`}>{STAGE[i.stage]}</span></td>
              <td><span className={`prio p-${i.priority}`}>{PRIO[i.priority]}</span></td>
              <td className="mono-cell muted">{i.parentKey ?? i.epicKey ?? '—'}</td>
              <td className="muted">{monthLabel((i.resolved ?? i.created).slice(0, 7))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {pager}
    </>
  )
}

const ICON = { crit: '●', warn: '▲', ok: '✓' }

export function InsightCard({ insight }: { insight: Insight }) {
  const { go } = useStore()
  const { items: rows, pager } = usePaged(insight.rows)
  return (
    <article className={`insight tone-border-${insight.tone}`}>
      <header>
        <span className={`ic ic-${insight.tone}`}>{ICON[insight.tone]}</span>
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
        <button className="link mono" onClick={() => go(insight.drill?.kind === 'delivery' ? 'deliveries' : 'bugs', insight.drill)}>Ver itens ↗</button>
      )}
    </article>
  )
}

/** Versão compacta: uma linha por alerta, para a visão geral. */
export function InsightList({ insights }: { insights: Insight[] }) {
  const { go } = useStore()
  const { items, pager } = usePaged(insights, 5)
  return (
    <>
      <ul className="insight-list">
        {items.map(i => (
          <li key={i.rule + i.title}>
            <span className={`ic ic-${i.tone}`}>{ICON[i.tone]}</span>
            <div className="grow">
              <strong>{i.title}</strong>
              <span className="muted small">{i.rows.map(r => `${r.squad} ${r.value}`).join(' · ')}</span>
            </div>
            <span className="chip mono">{SCOPE_LABEL[i.scope]}</span>
            {i.drill
              ? <button className="link mono" onClick={() => go(i.drill?.kind === 'delivery' ? 'deliveries' : 'bugs', i.drill)}>ver ↗</button>
              : <span className="link-spacer" />}
          </li>
        ))}
      </ul>
      {pager}
    </>
  )
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="segmented" role="tablist">
      {options.map(o => (
        <button key={o.id} role="tab" aria-selected={value === o.id} className={value === o.id ? 'on' : ''} onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  )
}
