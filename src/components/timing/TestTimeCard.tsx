import { Card } from '../Card'
import { usePaged } from '../../hooks/usePaged'
import { useStore } from '../../state'
import type { Issue, MonthKey } from '../../core/types'
import { fmtDays, stats, testDurations, testShare } from '../../core/timing'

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
          <div className="table-wrap" tabIndex={0} role="region" aria-label="Tabela (role para o lado se precisar)">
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

