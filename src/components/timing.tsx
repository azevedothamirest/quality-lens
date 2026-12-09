import { useMemo, useState } from 'react'
import { monthLabel } from '../core/period'
import { fixByPriority, fixDays, fmtDays, heatmap, stats, testDurations, testShare } from '../core/timing'
import type { Issue, MonthKey, Priority } from '../core/types'
import { useStore } from '../store'
import { usePaged } from './pager'
import { Card, Segmented } from './ui'

const PRIO: Record<Priority, string> = { highest: 'Crítica', high: 'Alta', medium: 'Média', low: 'Baixa', lowest: 'Mínima' }

function StatRow({ label, s }: { label: string; s: ReturnType<typeof stats> }) {
  return (
    <tr>
      <td><strong>{label}</strong></td>
      <td>{s.count}</td>
      <td>{fmtDays(s.avg)}</td>
      <td>{fmtDays(s.median)}</td>
      <td>{fmtDays(s.p90)}</td>
      <td className="muted">{fmtDays(s.max)}</td>
    </tr>
  )
}

const Head = ({ first }: { first: string }) => (
  <thead className="mono"><tr><th>{first}</th><th>Bugs</th><th>Média</th><th>Mediana</th><th title="90% dos bugs foram corrigidos até aqui">90% até</th><th>Mais lento</th></tr></thead>
)

/** Tempo de correção: abertura → resolução dos bugs resolvidos no período. */
export function FixTimeCard({ issues, months, teams }: { issues: Issue[]; months: MonthKey[]; teams?: string[] }) {
  const store = useStore()
  const { settings } = store
  const squads = teams ?? store.squads
  const [by, setBy] = useState<'priority' | 'team'>('priority')
  const rows = useMemo(() => by === 'priority'
    ? fixByPriority(issues, months).map(r => ({ label: PRIO[r.priority], s: r }))
    : squads.map(s => ({ label: settings.squads[s] ?? s, s: stats(fixDays(issues.filter(i => i.squad === s), months).map(x => x.days)) })).filter(r => r.s.count > 0),
  [by, issues, months, squads, settings])
  const all = stats(fixDays(issues, months).map(x => x.days))
  const ext = stats(fixDays(issues, months, 'externalBug').map(x => x.days))
  const page = usePaged(rows)
  return (
    <Card title="Tempo de correção" right={<Segmented value={by} onChange={setBy} options={[{ id: 'priority', label: 'Por gravidade' }, { id: 'team', label: 'Por time' }]} />}>
      <div className="mini-kpis">
        <div><span className="mono muted">Mediana geral</span><strong>{fmtDays(all.median)}</strong></div>
        <div><span className="mono muted">Bugs em produção</span><strong>{fmtDays(ext.median)}</strong></div>
        <div><span className="mono muted">90% corrigidos até</span><strong>{fmtDays(all.p90)}</strong></div>
      </div>
      {rows.length ? (
        <div className="table-wrap">
          <table><Head first={by === 'priority' ? 'Gravidade' : 'Time'} /><tbody>{page.items.map(r => <StatRow key={r.label} label={r.label} s={r.s} />)}</tbody></table>
        </div>
      ) : <p className="muted">Nenhum bug resolvido no período.</p>}
      {page.pager}
    </Card>
  )
}

/** Tempo em teste: quanto as entregas concluídas ficaram na fila de QA. */
export function TestTimeCard({ issues, months, teams }: { issues: Issue[]; months: MonthKey[]; teams?: string[] }) {
  const store = useStore()
  const { settings } = store
  const squads = teams ?? store.squads
  const all = stats(testDurations(issues, months))
  const share = testShare(issues, months)
  const rows = squads.map(s => ({ label: settings.squads[s] ?? s, s: stats(testDurations(issues.filter(i => i.squad === s), months)), share: testShare(issues.filter(i => i.squad === s), months) })).filter(r => r.s.count > 0)
  const page = usePaged(rows)
  const verdict = share === null ? null : share >= 40 ? 'O teste ocupa boa parte do ciclo: o gargalo pode estar no QA.' : 'A maior parte do ciclo acontece antes do teste: o gargalo está antes do QA.'
  return (
    <Card title="Tempo em teste">
      {all.count ? (
        <>
          <div className="mini-kpis">
            <div><span className="mono muted">Média</span><strong>{fmtDays(all.avg)}</strong></div>
            <div><span className="mono muted">Pior caso</span><strong>{fmtDays(all.max)}</strong></div>
            <div><span className="mono muted">Parte do ciclo em teste</span><strong>{share === null ? 'n/d' : `${Math.round(share)}%`}</strong></div>
          </div>
          {verdict && <p className="muted small">{verdict}</p>}
          <div className="table-wrap">
            <table>
              <thead className="mono"><tr><th>Time</th><th>Entregas</th><th>Média</th><th>Mediana</th><th>Pior caso</th><th>% do ciclo</th></tr></thead>
              <tbody>{page.items.map(r => (
                <tr key={r.label}><td><strong>{r.label}</strong></td><td>{r.s.count}</td><td>{fmtDays(r.s.avg)}</td><td>{fmtDays(r.s.median)}</td><td>{fmtDays(r.s.max)}</td><td>{r.share === null ? 'n/d' : `${Math.round(r.share)}%`}</td></tr>
              ))}</tbody>
            </table>
          </div>
          {page.pager}
        </>
      ) : <p className="muted">Sem dados de tempo em teste. Eles vêm da sincronização com o Jira (histórico de status) ou da coluna “Dias em teste” do CSV.</p>}
    </Card>
  )
}

/** Mapa de calor de bugs por épico ou componente ao longo dos meses. */
export function HeatmapCard({ issues, months }: { issues: Issue[]; months: MonthKey[] }) {
  const [by, setBy] = useState<'epic' | 'component'>('component')
  const shownMonths = months.slice(-12)
  const map = useMemo(() => heatmap(issues, shownMonths, by), [issues, shownMonths, by])
  const page = usePaged(map.rows)
  return (
    <Card title="Onde o produto é mais frágil" right={<Segmented value={by} onChange={setBy} options={[{ id: 'component', label: 'Por componente' }, { id: 'epic', label: 'Por épico' }]} />}>
      {map.rows.length ? (
        <div className="table-wrap">
          <table className="heat">
            <thead className="mono"><tr><th>{by === 'epic' ? 'Épico' : 'Componente'}</th>{shownMonths.map(m => <th key={m}>{monthLabel(m)}</th>)}<th>Total</th></tr></thead>
            <tbody>
              {page.items.map(r => (
                <tr key={r.group}>
                  <td><strong>{r.group}</strong></td>
                  {shownMonths.map(m => {
                    const n = r.cells.get(m) ?? 0
                    return <td key={m} className="heat-cell" style={{ ['--a' as string]: n / map.max }} title={`${n} bugs em ${monthLabel(m)}`}>{n || ''}</td>
                  })}
                  <td><strong>{r.total}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="muted">Nenhum bug no período.</p>}
      {page.pager}
    </Card>
  )
}
