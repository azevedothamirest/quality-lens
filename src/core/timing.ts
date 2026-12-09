import { median } from './metrics'
import { daysBetween, monthOf } from './period'
import type { Issue, MonthKey, Priority } from './types'

export interface DurationStats {
  count: number
  avg: number | null
  median: number | null
  /** 90% dos itens levaram até isso: mostra a cauda sem ser refém de um único caso extremo. */
  p90: number | null
  max: number | null
}

export function stats(days: number[]): DurationStats {
  if (!days.length) return { count: 0, avg: null, median: null, p90: null, max: null }
  const s = [...days].sort((a, b) => a - b)
  const round = (n: number) => Math.round(n * 10) / 10
  return {
    count: s.length,
    avg: round(s.reduce((a, b) => a + b, 0) / s.length),
    median: round(median(s)!),
    p90: round(s[Math.min(s.length - 1, Math.ceil(s.length * 0.9) - 1)]),
    max: round(s[s.length - 1]),
  }
}

/** Dias da abertura à resolução de cada bug resolvido no período. */
export function fixDays(issues: Issue[], months: MonthKey[], kind: 'internalBug' | 'externalBug' | 'all' = 'all') {
  const set = new Set(months)
  return issues
    .filter(i => (kind === 'all' ? i.kind === 'internalBug' || i.kind === 'externalBug' : i.kind === kind))
    .filter(i => i.stage === 'done' && i.resolved && set.has(monthOf(i)))
    .map(i => ({ issue: i, days: Math.max(0, daysBetween(i.created, i.resolved!)) }))
}

export const PRIORITY_ORDER: Priority[] = ['highest', 'high', 'medium', 'low', 'lowest']

export function fixByPriority(issues: Issue[], months: MonthKey[]) {
  const all = fixDays(issues, months)
  return PRIORITY_ORDER.map(p => ({ priority: p, ...stats(all.filter(x => x.issue.priority === p).map(x => x.days)) })).filter(r => r.count > 0)
}

/** Tempo que entregas concluídas no período passaram em teste. */
export function testDurations(issues: Issue[], months: MonthKey[]) {
  const set = new Set(months)
  return issues.filter(i => i.kind === 'delivery' && i.stage === 'done' && i.testDays !== undefined && set.has(monthOf(i))).map(i => i.testDays!)
}

/** Quanto do ciclo total (criação → conclusão) foi gasto em teste. Mostra se o gargalo é o QA ou o que vem antes. */
export function testShare(issues: Issue[], months: MonthKey[]): number | null {
  const set = new Set(months)
  const done = issues.filter(i => i.kind === 'delivery' && i.stage === 'done' && i.testDays !== undefined && i.resolved && set.has(monthOf(i)))
  const total = done.reduce((a, i) => a + Math.max(0.1, daysBetween(i.created, i.resolved!)), 0)
  if (!total) return null
  return Math.min(100, (done.reduce((a, i) => a + i.testDays!, 0) / total) * 100)
}

export const fmtDays = (d: number | null) => (d === null ? 'n/d' : d < 1 ? '< 1 dia' : `${d.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${d === 1 ? 'dia' : 'dias'}`)

/** Contagem de bugs por grupo (épico ou componente) × mês. */
export function heatmap(issues: Issue[], months: MonthKey[], by: 'epic' | 'component', limit = 10) {
  const set = new Set(months)
  const bugs = issues.filter(i => (i.kind === 'internalBug' || i.kind === 'externalBug') && i.stage !== 'cancelled' && set.has(monthOf(i)))
  const groups = new Map<string, Map<MonthKey, number>>()
  for (const b of bugs) {
    const keys = by === 'epic' ? [b.epicKey ?? 'Sem épico'] : b.components.length ? b.components : ['Sem componente']
    for (const k of keys) {
      const row = groups.get(k) ?? new Map()
      row.set(monthOf(b), (row.get(monthOf(b)) ?? 0) + 1)
      groups.set(k, row)
    }
  }
  const rows = [...groups].map(([group, cells]) => ({ group, cells, total: [...cells.values()].reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.total - a.total)
  const max = Math.max(1, ...rows.flatMap(r => [...r.cells.values()]))
  return { rows, max, limit }
}
