import type { Issue, MonthKey } from './types'

/** Item concluído pertence ao mês da resolução; aberto, ao mês de criação. */
export const monthOf = (i: Issue): MonthKey => (i.resolved ?? i.created).slice(0, 7)

export const MONTHS_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

export function monthLabel(m: MonthKey): string {
  const [y, mm] = m.split('-')
  return `${MONTHS_PT[Number(mm) - 1]}/${y.slice(2)}`
}

export function addMonths(m: MonthKey, n: number): MonthKey {
  const [y, mm] = m.split('-').map(Number)
  const d = new Date(Date.UTC(y, mm - 1 + n, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

export function monthRange(from: MonthKey, to: MonthKey): MonthKey[] {
  const out: MonthKey[] = []
  for (let m = from; m <= to; m = addMonths(m, 1)) out.push(m)
  return out
}

/** Período selecionável: um mês, trimestre, semestre ou ano. */
export interface Period {
  id: string // "2026-11" | "2026-Q4" | "2026-H2" | "2026"
  label: string
  months: MonthKey[]
  /** Períodos anteriores equivalentes, para comparação. */
  previous: (n: number) => Period[]
}

export function parsePeriod(id: string): Period {
  const year = Number(id.slice(0, 4))
  const build = (y: number, startMonth: number, len: number, label: string, mk: (y: number, idx: number) => string): Period => {
    const from = `${y}-${String(startMonth).padStart(2, '0')}`
    const months = monthRange(from, addMonths(from, len - 1))
    return {
      id: mk(y, startMonth),
      label,
      months,
      previous: n => Array.from({ length: n }, (_, k) => parsePeriod(shiftId(id, -(k + 1)))).reverse(),
    }
  }
  if (/^\d{4}-\d{2}$/.test(id)) {
    const m = Number(id.slice(5))
    return build(year, m, 1, monthLabel(id), () => id)
  }
  if (/^\d{4}-Q[1-4]$/.test(id)) {
    const q = Number(id.slice(6))
    return build(year, (q - 1) * 3 + 1, 3, `${q}º tri/${String(year).slice(2)}`, () => id)
  }
  if (/^\d{4}-H[12]$/.test(id)) {
    const h = Number(id.slice(6))
    return build(year, h === 1 ? 1 : 7, 6, `${h}º sem/${String(year).slice(2)}`, () => id)
  }
  return build(year, 1, 12, String(year), () => String(year))
}

function shiftId(id: string, by: number): string {
  if (/^\d{4}-\d{2}$/.test(id)) return addMonths(id, by)
  const year = Number(id.slice(0, 4))
  const m = id.match(/-(Q|H)(\d)$/)
  if (!m) return String(year + by)
  const per = m[1] === 'Q' ? 4 : 2
  const idx = year * per + Number(m[2]) - 1 + by
  return `${Math.floor(idx / per)}-${m[1]}${(idx % per) + 1}`
}

/** Opções do seletor de período, agrupadas por ano, do mais recente ao mais antigo. */
export interface PeriodGroup {
  year: string
  options: { id: string; label: string }[]
}

export function periodOptions(months: MonthKey[]): PeriodGroup[] {
  const years = [...new Set(months.map(m => m.slice(0, 4)))].sort().reverse()
  return years.map(y => {
    const ms = months.filter(m => m.startsWith(y)).sort().reverse()
    const qs = [...new Set(ms.map(m => Math.ceil(Number(m.slice(5)) / 3)))].sort().reverse()
    return {
      year: y,
      options: [
        { id: y, label: `${y} · ano todo` },
        ...[...new Set(ms.map(m => (Number(m.slice(5)) <= 6 ? 1 : 2)))].sort().reverse().map(h => ({ id: `${y}-H${h}`, label: `${h}º semestre` })),
        ...qs.map(q => ({ id: `${y}-Q${q}`, label: `${q}º trimestre` })),
        ...ms.map(m => ({ id: m, label: monthLabel(m) })),
      ],
    }
  })
}

export const daysBetween = (a: string, b: string) => (new Date(b).getTime() - new Date(a).getTime()) / 86_400_000

/** Mês corrente (AAAA-MM). */
export const currentMonth = (): MonthKey => new Date().toISOString().slice(0, 7)
