import { kindOf, PERIOD_KINDS, periodIdFor, periodsOfKind, type PeriodKind } from '../core/period'
import type { MonthKey } from '../core/types'

interface Props {
  value: string
  months: MonthKey[]
  onChange: (id: string) => void
}

/**
 * Período em dois passos: o tipo (mês, trimestre, semestre, ano) e qual deles.
 * As setas andam para o anterior/próximo; trocar o tipo mantém o mesmo momento.
 */
export function PeriodPicker({ value, months, onChange }: Props) {
  const kind = kindOf(value)
  const list = periodsOfKind(kind, months)
  const idx = list.findIndex(p => p.id === value)
  const changeKind = (k: PeriodKind) => {
    const ref = parsePeriodEnd(value, months)
    const target = periodIdFor(k, ref)
    const options = periodsOfKind(k, months)
    onChange(options.some(p => p.id === target) ? target : options[0]?.id ?? target)
  }
  return (
    <div className="period-picker">
      <div className="segmented" role="tablist" aria-label="Tipo de período">
        {PERIOD_KINDS.map(k => (
          <button key={k.id} role="tab" aria-selected={kind === k.id} className={kind === k.id ? 'on' : ''} onClick={() => changeKind(k.id)}>{k.label}</button>
        ))}
      </div>
      <div className="period-step">
        <button className="ghost" aria-label="Período anterior" disabled={idx < 0 || idx >= list.length - 1} onClick={() => onChange(list[idx + 1].id)}>‹</button>
        <select value={value} onChange={e => onChange(e.target.value)} aria-label="Período">
          {list.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
        <button className="ghost" aria-label="Próximo período" disabled={idx <= 0} onClick={() => onChange(list[idx - 1].id)}>›</button>
      </div>
    </div>
  )
}

/** Último mês com dados dentro do período atual (para trocar de tipo sem pular para outra época). */
function parsePeriodEnd(id: string, months: MonthKey[]): MonthKey {
  const inside = months.filter(m => periodIdFor(kindOf(id), m) === id)
  return inside.at(-1) ?? months.at(-1) ?? id
}
