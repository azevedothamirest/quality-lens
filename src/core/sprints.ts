import type { Issue, MonthKey } from './types'

export type CycleKind = 'sprint' | 'release'

export interface CycleRow {
  name: string
  /** Última conclusão do ciclo (para ordenar). */
  end: string
  delivered: number
  internalBugs: number
  externalBugs: number
  /** Bugs internos / entregas, em %. */
  rejection: number
  /** Bugs em produção / entregas, em %. */
  external: number
  /** Entregas sem nenhum bug interno, em %. */
  firstPass: number
}

const pct = (n: number, d: number) => Math.round((n / d) * 1000) / 10

/**
 * Agrupa as entregas concluídas por sprint ou versão e liga a elas os bugs
 * (pelo item pai). Só entram ciclos com alguma entrega concluída nos meses dados.
 */
export function cycles(issues: Issue[], by: CycleKind, months: MonthKey[]): CycleRow[] {
  const inPeriod = new Set(months)
  const groups = new Map<string, Issue[]>()
  for (const i of issues) {
    const name = i[by]
    if (i.kind !== 'delivery' || i.stage !== 'done' || !name || !i.resolved) continue
    const list = groups.get(name) ?? []
    list.push(i)
    groups.set(name, list)
  }
  const bugsOf = new Map<string, { internal: number; external: number }>()
  for (const b of issues) {
    if (!b.parentKey || (b.kind !== 'internalBug' && b.kind !== 'externalBug')) continue
    const c = bugsOf.get(b.parentKey) ?? { internal: 0, external: 0 }
    if (b.kind === 'internalBug') c.internal++
    else c.external++
    bugsOf.set(b.parentKey, c)
  }
  const rows: CycleRow[] = []
  for (const [name, list] of groups) {
    if (!list.some(i => inPeriod.has(i.resolved!.slice(0, 7)))) continue
    let internalBugs = 0, externalBugs = 0, clean = 0
    for (const d of list) {
      const c = bugsOf.get(d.key)
      internalBugs += c?.internal ?? 0
      externalBugs += c?.external ?? 0
      if (!c?.internal) clean++
    }
    rows.push({
      name,
      end: list.map(i => i.resolved!).sort().at(-1)!,
      delivered: list.length,
      internalBugs,
      externalBugs,
      rejection: pct(internalBugs, list.length),
      external: pct(externalBugs, list.length),
      firstPass: pct(clean, list.length),
    })
  }
  return rows.sort((a, b) => a.end.localeCompare(b.end))
}
