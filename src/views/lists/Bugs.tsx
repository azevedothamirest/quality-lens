import { useMemo, useState } from 'react'
import { Card, FixTimeCard, HeatmapCard, IssueTable, Segmented } from '../../components'
import { isCritical } from '../../core/classify'
import { useScoped, useStore } from '../../state'
import { usePaged } from '../../hooks/usePaged'
import { DrillBanner } from './DrillBanner'
import { byDate, search, useFilteredIssues } from './filters'
import { plural } from '../../core/text'

export function Bugs() {
  const { period, drill, issues } = useStore()
  const scoped = useScoped()
  const heatMonths = period.months.length >= 6 ? period.months : period.previous(1)[0].months.concat(period.months).slice(-6)
  const base = useFilteredIssues(['internalBug', 'externalBug'])
  const [kind, setKind] = useState<'all' | 'internalBug' | 'externalBug'>(drill?.kind === 'internalBug' || drill?.kind === 'externalBug' ? drill.kind : 'all')
  const [q, setQ] = useState('')
  const [critical, setCritical] = useState(false)
  let list = kind === 'all' ? base : base.filter(i => i.kind === kind)
  if (critical) list = list.filter(i => isCritical(i.priority))
  list = search(list, q).sort(byDate)

  // Rastreabilidade: quais entregas originaram mais bugs.
  const origins = useMemo(() => {
    const map = new Map<string, number>()
    list.forEach(b => b.parentKey && map.set(b.parentKey, (map.get(b.parentKey) ?? 0) + 1))
    return [...map].sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ k, n, title: issues.find(i => i.key === k)?.title ?? '' }))
  }, [list, issues])
  const originPage = usePaged(origins)

  return (
    <>
      <section className="hero compact">
        <span className="mono muted">Ocorrências · {period.label}</span>
        <h1>Bugs, <span className="mark">com origem</span></h1>
      </section>
      <DrillBanner />
      <div className="grid">
        {origins.length > 0 && (
          <Card title="Entregas que mais geraram bugs">
            <ul className="queue">
              {originPage.items.map(o => <li key={o.k}><span className="mono-cell">{o.k}</span><span className="grow">{o.title}</span><span className="badge bg-warn">{o.n}</span></li>)}
            </ul>
            {originPage.pager}
          </Card>
        )}
        <FixTimeCard issues={scoped} months={period.months} />
        <HeatmapCard issues={scoped} months={heatMonths} />
        <Card title={plural(list.length, 'bug')} right={
          <div className="toolbar">
            <input placeholder="Buscar chave ou título" value={q} onChange={e => setQ(e.target.value)} />
            <label className="check"><input type="checkbox" checked={critical} onChange={e => setCritical(e.target.checked)} /> só críticos</label>
            <Segmented value={kind} onChange={setKind} options={[{ id: 'all', label: 'Todos' }, { id: 'internalBug', label: 'Internos' }, { id: 'externalBug', label: 'Externos' }]} />
          </div>
        }>
          <IssueTable issues={list} showKind empty="Nenhum bug com esses filtros. 🎉" />
        </Card>
      </div>
    </>
  )
}
