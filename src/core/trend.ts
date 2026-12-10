import { computeMetrics, type Metrics } from './metrics'
import { addMonths, monthLabel, monthRange } from './period'
import type { Goals, Issue, MonthKey } from './types'

/** Uma reta que passa o mais perto possível dos pontos (mínimos quadrados). */
export function linearFit(points: { x: number; y: number }[]): { slope: number; intercept: number } | null {
  if (points.length < 3) return null
  const n = points.length
  const sx = points.reduce((s, p) => s + p.x, 0)
  const sy = points.reduce((s, p) => s + p.y, 0)
  const sxx = points.reduce((s, p) => s + p.x * p.x, 0)
  const sxy = points.reduce((s, p) => s + p.x * p.y, 0)
  const d = n * sxx - sx * sx
  if (d === 0) return null
  const slope = (n * sxy - sx * sy) / d
  return { slope, intercept: (sy - slope * sx) / n }
}

export type Outlook =
  | { kind: 'reaches'; month: MonthKey } // fora da meta, mas chega lá nesse ritmo
  | { kind: 'drifting' } // fora da meta e se afastando
  | { kind: 'holding' } // dentro da meta e estável ou melhorando
  | { kind: 'leaving'; month: MonthKey } // dentro da meta, mas sai nesse ritmo
  | { kind: 'flat' } // fora da meta e parado
  | { kind: 'unknown' } // poucos meses com dado

export interface TrendSeries {
  id: 'rejection' | 'external' | 'firstPass' | 'score'
  label: string
  unit: '%' | ''
  goal: number
  higherIsBetter: boolean
  /** Valor por mês (null = sem dado). */
  points: { month: MonthKey; value: number | null }[]
  /** Projeção para os próximos meses, a partir da reta. */
  forecast: { month: MonthKey; value: number }[]
  /** Variação média por mês. */
  slope: number | null
  outlook: Outlook
}

/** Nota "boa" a partir de 85 (mesma faixa do selo verde). */
export const SCORE_GOAL = 85

const DEFS: { id: TrendSeries['id']; label: string; unit: TrendSeries['unit']; higherIsBetter: boolean; get: (m: Metrics) => number | null; goal: (g: Goals) => number }[] = [
  { id: 'rejection', label: 'Retrabalho', unit: '%', higherIsBetter: false, get: m => m.rejection, goal: g => g.rejection },
  { id: 'external', label: 'Bugs em produção', unit: '%', higherIsBetter: false, get: m => m.externalRate, goal: g => g.external },
  { id: 'firstPass', label: 'Aprovadas no 1º ciclo', unit: '%', higherIsBetter: true, get: m => m.firstPass, goal: g => g.firstPass },
  { id: 'score', label: 'Nota de qualidade', unit: '', higherIsBetter: true, get: m => m.score, goal: () => SCORE_GOAL },
]

/** Até onde a projeção olha para frente. */
export const HORIZON = 12

/**
 * Para cada indicador: o histórico mensal até `end`, a reta dos últimos `window` meses
 * e o que acontece se o ritmo continuar.
 */
export function trends(issues: Issue[], end: MonthKey, goals: Goals, { history = 12, window = 6, ahead = 3 } = {}): TrendSeries[] {
  const months = monthRange(addMonths(end, -(history - 1)), end)
  const perMonth = months.map(m => ({ month: m, metrics: computeMetrics(issues, [m]) }))
  return DEFS.map(def => {
    const points = perMonth.map(p => ({ month: p.month, value: round1(def.get(p.metrics)) }))
    const recent = points.slice(-window).map((p, i) => ({ x: i, y: p.value })).filter((p): p is { x: number; y: number } => p.y !== null)
    const fit = linearFit(recent)
    const goal = def.goal(goals)
    const lastX = window - 1
    const at = (k: number) => (fit ? fit.intercept + fit.slope * (lastX + k) : 0)
    const forecast = fit ? Array.from({ length: ahead }, (_, k) => ({ month: addMonths(end, k + 1), value: round1(clamp(at(k + 1))) })) : []
    return {
      id: def.id,
      label: def.label,
      unit: def.unit,
      goal,
      higherIsBetter: def.higherIsBetter,
      points,
      forecast,
      slope: fit ? round1(fit.slope) : null,
      outlook: fit ? outlookOf(at, goal, def.higherIsBetter, fit.slope, end) : { kind: 'unknown' },
    }
  })
}

/** Variação abaixo disto por mês conta como "parado". */
const FLAT = 0.3

function outlookOf(at: (k: number) => number, goal: number, higherIsBetter: boolean, slope: number, end: MonthKey): Outlook {
  const ok = (v: number) => (higherIsBetter ? v >= goal : v <= goal)
  const improving = higherIsBetter ? slope > FLAT : slope < -FLAT
  const worsening = higherIsBetter ? slope < -FLAT : slope > FLAT
  const firstMonth = (cond: (v: number) => boolean) => {
    for (let k = 1; k <= HORIZON; k++) if (cond(at(k))) return addMonths(end, k)
    return null
  }
  if (ok(at(0))) {
    if (!worsening) return { kind: 'holding' }
    const m = firstMonth(v => !ok(v))
    return m ? { kind: 'leaving', month: m } : { kind: 'holding' }
  }
  if (improving) {
    const m = firstMonth(ok)
    return m ? { kind: 'reaches', month: m } : { kind: 'flat' }
  }
  return worsening ? { kind: 'drifting' } : { kind: 'flat' }
}

/** Frase curta para cada situação. */
export function describeOutlook(s: Pick<TrendSeries, 'label' | 'outlook'>): string {
  const o = s.outlook
  switch (o.kind) {
    case 'reaches': return `Nesse ritmo, bate a meta em ${monthLabel(o.month)}.`
    case 'leaving': return `Dentro da meta, mas nesse ritmo sai dela em ${monthLabel(o.month)}.`
    case 'holding': return 'Dentro da meta e sem sinal de piora.'
    case 'drifting': return 'Fora da meta e se afastando dela.'
    case 'flat': return 'Fora da meta e sem melhora clara nos últimos meses.'
    case 'unknown': return 'Poucos meses com dados para medir o ritmo.'
  }
}

function round1(v: number): number
function round1(v: number | null): number | null
function round1(v: number | null) {
  return v === null ? null : Math.round(v * 10) / 10
}
/** Percentuais e nota ficam sempre entre 0 e 100. */
const clamp = (v: number) => Math.max(0, Math.min(100, v))
