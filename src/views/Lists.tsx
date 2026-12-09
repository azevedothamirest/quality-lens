import { useMemo, useState } from 'react'
import { Card, IssueTable, Segmented } from '../components/ui'
import { isCritical } from '../core/classify'
import { monthOf } from '../core/period'
import type { Issue, Stage } from '../core/types'
import { useScoped, useStore } from '../store'
import { usePaged } from '../components/pager'
import { FixTimeCard, HeatmapCard } from '../components/timing'

function useFiltered(kinds: Issue['kind'][]) {
  const { period, drill } = useStore()
  const scoped = useScoped()
  return useMemo(() => {
    let list = scoped.filter(i => kinds.includes(i.kind))
    if (drill?.keys?.length) return list.filter(i => drill.keys!.includes(i.key))
    if (drill?.squad) list = list.filter(i => i.squad === drill.squad)
    if (drill?.kind) list = list.filter(i => i.kind === drill.kind)
    const months = new Set(drill?.months ?? period.months)
    return list.filter(i => months.has(monthOf(i)))
  }, [scoped, kinds, drill, period])
}

function DrillBanner() {
  const { drill, clearDrill, settings } = useStore()
  if (!drill) return null
  const parts = [
    drill.squad && (settings.squads[drill.squad] ?? drill.squad),
    drill.keys?.length && `${drill.keys.length} itens do alerta`,
  ].filter(Boolean)
  return (
    <div className="drill">
      <span className="mono">Filtro do alerta</span> {parts.join(' · ')}
      <button className="link mono" onClick={clearDrill}>limpar ✕</button>
    </div>
  )
}

function search(list: Issue[], q: string) {
  const s = q.trim().toLowerCase()
  return s ? list.filter(i => i.key.toLowerCase().includes(s) || i.title.toLowerCase().includes(s)) : list
}

const byDate = (a: Issue, b: Issue) => (b.resolved ?? b.created).localeCompare(a.resolved ?? a.created)

export function Deliveries() {
  const { period } = useStore()
  const base = useFiltered(['delivery'])
  const { issues } = useStore()
  const [stage, setStage] = useState<'all' | Stage>('all')
  const [q, setQ] = useState('')
  const [onlyBugged, setOnlyBugged] = useState(false)
  const bugged = useMemo(() => new Set(issues.filter(i => i.kind === 'internalBug' || i.kind === 'externalBug').map(i => i.parentKey)), [issues])
  let list = stage === 'all' ? base : base.filter(i => i.stage === stage)
  if (onlyBugged) list = list.filter(i => bugged.has(i.key))
  list = search(list, q).sort(byDate)
  return (
    <>
      <section className="hero compact">
        <span className="mono muted">Entregas · {period.label}</span>
        <h1>Tudo que <span className="mark">saiu</span> (e o que está saindo)</h1>
      </section>
      <DrillBanner />
      <div className="grid">
        <Card title={`${list.length} entregas`} right={
          <div className="toolbar">
            <input placeholder="Buscar chave ou título" value={q} onChange={e => setQ(e.target.value)} />
            <label className="check"><input type="checkbox" checked={onlyBugged} onChange={e => setOnlyBugged(e.target.checked)} /> com bugs</label>
            <Segmented value={stage} onChange={setStage} options={[
              { id: 'all', label: 'Todas' }, { id: 'done', label: 'Concluídas' }, { id: 'test', label: 'Em teste' }, { id: 'dev', label: 'Em desenvolvimento' }, { id: 'backlog', label: 'A fazer' },
            ]} />
          </div>
        }>
          <IssueTable issues={list} empty="Nenhuma entrega com esses filtros." />
        </Card>
      </div>
    </>
  )
}

export function Bugs() {
  const { period, drill, issues } = useStore()
  const scoped = useScoped()
  const heatMonths = period.months.length >= 6 ? period.months : period.previous(1)[0].months.concat(period.months).slice(-6)
  const base = useFiltered(['internalBug', 'externalBug'])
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
        <Card title={`${list.length} bugs`} right={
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
