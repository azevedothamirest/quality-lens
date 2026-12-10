import { computeMetrics, type Metrics } from './metrics'
import { fixDays, stats, testDurations } from './timing'
import type { Issue, MonthKey } from './types'

/** Uma linha da comparação entre dois períodos. */
export interface CompareRow {
  id: string
  label: string
  unit: '%' | 'dias' | ''
  /** Se subir é bom (entregas) ou ruim (retrabalho). */
  higherIsBetter: boolean
  a: number | null
  b: number | null
  /** b − a; null se faltar um dos lados. */
  delta: number | null
  /** 'better' | 'worse' | 'same' | 'na' — já considerando o sentido bom. */
  trend: Trend
}

export type Trend = 'better' | 'worse' | 'same' | 'na'

/** Variações menores que isto contam como "estável" (evita destacar ruído). */
const SAME: Record<CompareRow['unit'], number> = { '%': 1, dias: 0.5, '': 0 }

interface Indicator {
  id: string
  label: string
  unit: CompareRow['unit']
  higherIsBetter: boolean
  get: (m: Metrics, issues: Issue[], months: MonthKey[]) => number | null
}

const round1 = (v: number | null) => (v === null ? null : Math.round(v * 10) / 10)

export const INDICATORS: Indicator[] = [
  { id: 'delivered', label: 'Entregas concluídas', unit: '', higherIsBetter: true, get: m => m.delivered },
  { id: 'score', label: 'Nota de qualidade', unit: '', higherIsBetter: true, get: m => m.score },
  { id: 'rejection', label: 'Rejeição (retrabalho)', unit: '%', higherIsBetter: false, get: m => round1(m.rejection) },
  { id: 'external', label: 'Bugs em produção', unit: '%', higherIsBetter: false, get: m => round1(m.externalRate) },
  { id: 'critical', label: 'Bugs críticos em produção', unit: '', higherIsBetter: false, get: m => m.criticalExternal },
  { id: 'firstPass', label: 'Aprovadas no 1º ciclo de QA', unit: '%', higherIsBetter: true, get: m => round1(m.firstPass) },
  { id: 'flow', label: 'Eficiência do fluxo', unit: '%', higherIsBetter: true, get: m => round1(m.flowEfficiency) },
  { id: 'fix', label: 'Tempo de correção (mediana)', unit: 'dias', higherIsBetter: false, get: (_, i, ms) => round1(stats(fixDays(i, ms).map(x => x.days)).median) },
  { id: 'test', label: 'Tempo em teste (mediana)', unit: 'dias', higherIsBetter: false, get: (_, i, ms) => round1(stats(testDurations(i, ms)).median) },
]

export function trendOf(a: number | null, b: number | null, higherIsBetter: boolean, unit: CompareRow['unit']): Trend {
  if (a === null || b === null) return 'na'
  const d = b - a
  if (Math.abs(d) <= SAME[unit]) return 'same'
  return d > 0 === higherIsBetter ? 'better' : 'worse'
}

/** Compara os mesmos indicadores em dois conjuntos de meses (A = antes, B = depois). */
export function comparePeriods(issues: Issue[], a: MonthKey[], b: MonthKey[]): CompareRow[] {
  const ma = computeMetrics(issues, a)
  const mb = computeMetrics(issues, b)
  return INDICATORS.map(ind => {
    const va = ind.get(ma, issues, a)
    const vb = ind.get(mb, issues, b)
    return {
      id: ind.id,
      label: ind.label,
      unit: ind.unit,
      higherIsBetter: ind.higherIsBetter,
      a: va,
      b: vb,
      delta: va === null || vb === null ? null : round1(vb - va),
      trend: trendOf(va, vb, ind.higherIsBetter, ind.unit),
    }
  })
}

/** Nota de cada time nos dois períodos, do que mais melhorou ao que mais piorou. */
export function compareTeams(issues: Issue[], squads: string[], a: MonthKey[], b: MonthKey[]) {
  return squads
    .map(s => {
      const mine = issues.filter(i => i.squad === s)
      const sa = computeMetrics(mine, a).score
      const sb = computeMetrics(mine, b).score
      return { squad: s, a: sa, b: sb, delta: sa === null || sb === null ? null : sb - sa, trend: trendOf(sa, sb, true, '') }
    })
    .sort((x, y) => (y.delta ?? -Infinity) - (x.delta ?? -Infinity))
}
