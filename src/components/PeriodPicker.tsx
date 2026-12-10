import { kindOf, periodIdFor, periodsOfKind, type PeriodKind } from '../core/period'
import type { MonthKey } from '../core/types'

interface Props {
  value: string
  months: MonthKey[]
  onChange: (id: string) => void
}

const KINDS: { id: PeriodKind; label: string }[] = [
  { id: 'year', label: 'Ano todo' },
  { id: 'half', label: 'Semestre' },
  { id: 'quarter', label: 'Trimestre' },
  { id: 'month', label: 'Mês' },
]

/**
 * Período em três passos: o ano, o recorte (ano todo, semestre, trimestre, mês)
 * e qual deles, só entre os que existem naquele ano.
 */
export function PeriodPicker({ value, months, onChange }: Props) {
  const year = value.slice(0, 4)
  const kind = kindOf(value)
  const years = [...new Set(months.map(m => m.slice(0, 4)))].sort().reverse()
  const inYear = (y: string) => months.filter(m => m.startsWith(y))

  /** Vai para o recorte `k` no ano `y`, ficando o mais perto possível do momento atual. */
  const pick = (k: PeriodKind, y: string) => {
    const ms = inYear(y)
    if (k === 'year' || !ms.length) return onChange(y)
    const ref = value.length > 4 ? `${y}${lastMonthOf(value, months).slice(4)}` : ms.at(-1)!
    const target = periodIdFor(k, ref)
    const options = periodsOfKind(k, ms)
    onChange(options.some(p => p.id === target) ? target : options[0].id)
  }

  const options = kind === 'year' ? [] : periodsOfKind(kind, inYear(year)).reverse()

  return (
    <div className="period-picker">
      <select className="period-year" value={year} onChange={e => pick(kind, e.target.value)} aria-label="Ano">
        {years.map(y => <option key={y} value={y}>{y}</option>)}
      </select>
      <div className="segmented" role="tablist" aria-label="Recorte do ano">
        {KINDS.map(k => (
          <button key={k.id} role="tab" aria-selected={kind === k.id} className={kind === k.id ? 'on' : ''} onClick={() => pick(k.id, year)}>{k.label}</button>
        ))}
      </div>
      {kind !== 'year' && (
        <select className="period-part" value={value} onChange={e => onChange(e.target.value)} aria-label="Período">
          {options.map(p => <option key={p.id} value={p.id}>{shortLabel(p.id, p.label)}</option>)}
        </select>
      )}
    </div>
  )
}

/** Sem o ano no rótulo, já que ele está no primeiro seletor: "4º tri", "Dez". */
function shortLabel(id: string, label: string) {
  const k = kindOf(id)
  if (k === 'quarter') return `${id.slice(-1)}º trimestre`
  if (k === 'half') return `${id.slice(-1)}º semestre`
  return label.split('/')[0]
}

/** Último mês do período atual (para trocar de ano ou de recorte sem pular de época). */
function lastMonthOf(id: string, months: MonthKey[]): MonthKey {
  const inside = months.filter(m => periodIdFor(kindOf(id), m) === id)
  return inside.at(-1) ?? `${id.slice(0, 4)}-12`
}
