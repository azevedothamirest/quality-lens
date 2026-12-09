import { useState } from 'react'
import { Card } from '../../components'
import { currentMonth, monthLabel } from '../../core/period'
import type { Milestone } from '../../core/types'
import { usePaged } from '../../hooks/usePaged'

/** Eventos anotados na linha do tempo, para explicar picos nos gráficos. */
export function MilestonesCard({ milestones, onChange }: { milestones: Milestone[]; onChange: (m: Milestone[]) => void }) {
  const [month, setMonth] = useState(currentMonth)
  const [label, setLabel] = useState('')
  const sorted = [...milestones].sort((a, b) => b.month.localeCompare(a.month))
  const page = usePaged(sorted)
  const add = () => {
    if (!label.trim() || !month) return
    onChange([...milestones, { id: crypto.randomUUID(), month, label: label.trim().slice(0, 60) }])
    setLabel('')
  }
  return (
    <Card title="Marcos na linha do tempo" span={12}>
      <p className="muted small">Anote eventos que explicam picos, como “release grande” ou “time trocou de QA”. Eles aparecem no gráfico da visão geral.</p>
      <form className="row" onSubmit={e => { e.preventDefault(); add() }}>
        <input type="month" value={month} onChange={e => setMonth(e.target.value)} aria-label="Mês do marco" />
        <input className="grow-input" value={label} maxLength={60} placeholder="O que aconteceu?" onChange={e => setLabel(e.target.value)} aria-label="Descrição do marco" />
        <button className="pill" type="submit" disabled={!label.trim()}>Adicionar</button>
      </form>
      {sorted.length > 0 && (
        <ul className="queue">
          {page.items.map(m => (
            <li key={m.id}>
              <span className="mono-cell">{monthLabel(m.month)}</span>
              <span className="grow">{m.label}</span>
              <button className="link mono" onClick={() => onChange(milestones.filter(x => x.id !== m.id))} aria-label={`Remover ${m.label}`}>remover</button>
            </li>
          ))}
        </ul>
      )}
      {page.pager}
    </Card>
  )
}
