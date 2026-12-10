import { useMemo, useState } from 'react'
import { Card, IssueTable, PageHeader, Segmented } from '../../components'
import type { Stage } from '../../core/types'
import { useStore } from '../../state'
import { DrillBanner } from './DrillBanner'
import { byDate, search, useFilteredIssues } from './filters'
import { plural } from '../../core/text'

export function Deliveries() {
  const { period } = useStore()
  const base = useFilteredIssues(['delivery'])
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
      <PageHeader title="Entregas" description="Tudo o que foi concluído no período e o que ainda está em andamento." context={period.label} />
      <DrillBanner />
      <div className="grid">
        <Card title={plural(list.length, 'entrega')} right={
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
