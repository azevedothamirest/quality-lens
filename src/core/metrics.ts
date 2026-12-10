import { isCritical } from './classify'
import { monthOf } from './period'
import type { Goals, Issue, MonthKey } from './types'
import { fmtNumber } from './text'

/** Abaixo disso a amostra é sinalizada e não concorre a destaques. */
export const SMALL_SAMPLE = 5

export interface Metrics {
  delivered: number
  started: number // dev + test + done (exclui backlog/cancelado)
  inTest: number
  inDev: number
  inBacklog: number
  internalBugs: number
  externalBugs: number
  criticalExternal: number
  /** Entregas concluídas que tiveram ≥1 bug interno ligado. */
  deliveredWithBugs: number
  /** null = sem base (nenhuma entrega) → exibir "n/d", nunca 0% nem 100%. */
  rejection: number | null
  externalRate: number | null
  criticalRate: number | null
  firstPass: number | null
  /** (entregues + metade das em teste) / iniciadas */
  completion: number | null
  /** entregues / iniciadas — fórmula única em tela e relatório */
  flowEfficiency: number | null
  score: number | null
  smallSample: boolean
}

const pct = (n: number, d: number) => (d > 0 ? (n / d) * 100 : null)

/** Score 0–100: bugs externos pesam 3× os internos; críticos em produção pesam o dobro. */
export function qualityScore(rejection: number | null, external: number | null, critical: number | null): number | null {
  if (rejection === null || external === null || critical === null) return null
  const s = 100 - rejection * 0.5 - external * 1.5 - critical * 3
  return Math.round(Math.max(0, Math.min(100, s)))
}

export function scoreBand(s: number | null): { label: string; tone: 'ok' | 'warn' | 'crit' | 'na' } {
  if (s === null) return { label: 'n/d', tone: 'na' }
  if (s >= 95) return { label: 'Excelente', tone: 'ok' }
  if (s >= 85) return { label: 'Bom', tone: 'ok' }
  if (s >= 70) return { label: 'Atenção', tone: 'warn' }
  if (s >= 50) return { label: 'Ruim', tone: 'crit' }
  return { label: 'Crítico', tone: 'crit' }
}

/**
 * Calcula todas as métricas de um recorte. `issues` deve vir já filtrado por squad;
 * `months` define o período. Fonte única para telas, insights e relatório.
 */
export function computeMetrics(issues: Issue[], months: MonthKey[] | Set<MonthKey>): Metrics {
  const inPeriod = months instanceof Set ? months : new Set(months)
  const scoped = issues.filter(i => i.stage !== 'cancelled' && inPeriod.has(monthOf(i)))
  const deliveries = scoped.filter(i => i.kind === 'delivery')
  const internal = scoped.filter(i => i.kind === 'internalBug')
  const external = scoped.filter(i => i.kind === 'externalBug')

  const delivered = deliveries.filter(i => i.stage === 'done')
  const inTest = deliveries.filter(i => i.stage === 'test').length
  const inDev = deliveries.filter(i => i.stage === 'dev').length
  const inBacklog = deliveries.filter(i => i.stage === 'backlog').length
  const started = delivered.length + inTest + inDev

  // Bugs internos de qualquer período contam para saber se a entrega passou de primeira.
  const bugged = new Set(issues.filter(i => i.kind === 'internalBug' && i.parentKey).map(i => i.parentKey!))
  const deliveredWithBugs = delivered.filter(d => bugged.has(d.key)).length
  const criticalExternal = external.filter(b => isCritical(b.priority)).length

  const d = delivered.length
  const rejection = pct(internal.length, d)
  const externalRate = pct(external.length, d)
  const criticalRate = pct(criticalExternal, d)

  return {
    delivered: d,
    started,
    inTest,
    inDev,
    inBacklog,
    internalBugs: internal.length,
    externalBugs: external.length,
    criticalExternal,
    deliveredWithBugs,
    rejection,
    externalRate,
    criticalRate,
    firstPass: pct(d - deliveredWithBugs, d),
    completion: pct(d + inTest * 0.5, started),
    flowEfficiency: pct(d, started),
    score: qualityScore(rejection, externalRate, criticalRate),
    smallSample: d > 0 && d < SMALL_SAMPLE,
  }
}

export interface OrgScore {
  weighted: number | null
  simple: number | null
  /** Divergência ≥ 8 pontos indica volume concentrado em squads de qualidade diferente. */
  divergent: boolean
}

export function orgScore(bySquad: { metrics: Metrics }[]): OrgScore {
  const ranked = bySquad.filter(s => s.metrics.score !== null)
  if (!ranked.length) return { weighted: null, simple: null, divergent: false }
  const totalD = ranked.reduce((a, s) => a + s.metrics.delivered, 0)
  const weighted = Math.round(ranked.reduce((a, s) => a + s.metrics.score! * s.metrics.delivered, 0) / totalD)
  const simple = Math.round(ranked.reduce((a, s) => a + s.metrics.score!, 0) / ranked.length)
  return { weighted, simple, divergent: Math.abs(weighted - simple) >= 8 }
}

export const withinGoal = {
  rejection: (m: Metrics, g: Goals) => (m.rejection === null ? null : m.rejection <= g.rejection),
  external: (m: Metrics, g: Goals) => (m.externalRate === null ? null : m.externalRate <= g.external),
  firstPass: (m: Metrics, g: Goals) => (m.firstPass === null ? null : m.firstPass >= g.firstPass),
}

export function median(xs: number[]): number | null {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

export const fmtPct = (v: number | null, digits = 0) => (v === null ? 'n/d' : `${fmtNumber(v, digits)}%`)
export const fmtNum = (v: number | null) => (v === null ? 'n/d' : String(v))
