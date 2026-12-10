import { useMemo, useState } from 'react'
import { Card } from '../Card'
import { Segmented } from '../Segmented'
import { usePaged } from '../../hooks/usePaged'
import { useStore } from '../../state'
import type { Issue, MonthKey } from '../../core/types'
import { PRIORITY_LABEL } from '../labels'
import { fixByPriority, fixDays, fmtDays, stats } from '../../core/timing'
import { StatHead, StatRow } from './StatTable'

/** Tempo de correção: abertura → resolução dos bugs resolvidos no período. */
export function FixTimeCard({ issues, months, teams }: { issues: Issue[]; months: MonthKey[]; teams?: string[] }) {
  const store = useStore()
  const { settings } = store
  const squads = teams ?? store.squads
  const [by, setBy] = useState<'priority' | 'team'>('priority')
  const rows = useMemo(() => by === 'priority'
    ? fixByPriority(issues, months).map(r => ({ label: PRIORITY_LABEL[r.priority], s: r }))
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
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Tabela (role para o lado se precisar)">
          <table><StatHead first={by === 'priority' ? 'Gravidade' : 'Time'} /><tbody>{page.items.map(r => <StatRow key={r.label} label={r.label} s={r.s} />)}</tbody></table>
        </div>
      ) : <p className="muted">Nenhum bug resolvido no período.</p>}
      {page.pager}
    </Card>
  )
}

