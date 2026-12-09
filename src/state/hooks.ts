import { useContext, useMemo } from 'react'
import { StoreContext } from './context'

export function useStore() {
  const c = useContext(StoreContext)
  if (!c) throw new Error('useStore precisa estar dentro do <StoreProvider>')
  return c
}

/** Itens dos times selecionados no filtro. */
export function useScoped() {
  const { issues, squads } = useStore()
  return useMemo(() => issues.filter(i => squads.includes(i.squad)), [issues, squads])
}
