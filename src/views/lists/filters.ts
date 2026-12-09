import { useMemo } from 'react'
import { monthOf } from '../../core/period'
import type { Issue } from '../../core/types'
import { useScoped, useStore } from '../../state'

/** Itens dos tipos pedidos, no período e times do filtro (ou no recorte do alerta aberto). */
export function useFilteredIssues(kinds: Issue['kind'][]) {
  const { period, drill } = useStore()
  const scoped = useScoped()
  return useMemo(() => {
    let list = scoped.filter(i => kinds.includes(i.kind))
    if (drill?.keys?.length) return list.filter(i => drill.keys!.includes(i.key))
    if (drill?.squad) list = list.filter(i => i.squad === drill.squad)
    if (drill?.kind) list = list.filter(i => i.kind === drill.kind)
    const months = new Set(drill?.months ?? period.months)
    return list.filter(i => months.has(monthOf(i)))
  }, [scoped, kinds, drill, period])
}

/** Busca por chave ou título. */
export function search(list: Issue[], q: string) {
  const s = q.trim().toLowerCase()
  return s ? list.filter(i => i.key.toLowerCase().includes(s) || i.title.toLowerCase().includes(s)) : list
}

/** Mais recentes primeiro (resolução, ou criação se ainda aberto). */
export const byDate = (a: Issue, b: Issue) => (b.resolved ?? b.created).localeCompare(a.resolved ?? a.created)
