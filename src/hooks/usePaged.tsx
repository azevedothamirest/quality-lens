import { useState } from 'react'
import { Pager } from '../components/Pager'
import { usePrinting } from './usePrinting'

export const PAGE_SIZE = 10

/**
 * Pagina qualquer lista. Volta para a página 1 quando a lista muda de tamanho (filtro novo)
 * e nunca fica numa página que deixou de existir. Ao imprimir, mostra tudo.
 */
export function usePaged<T>(items: T[], size = PAGE_SIZE) {
  const printing = usePrinting()
  // A página vale só para o tamanho de lista em que foi escolhida.
  const [state, setState] = useState({ page: 0, length: items.length })
  const pages = Math.max(1, Math.ceil(items.length / size))
  const page = state.length === items.length ? Math.min(state.page, pages - 1) : 0
  const setPage = (p: number) => setState({ page: p, length: items.length })
  return {
    items: printing ? items : items.slice(page * size, page * size + size),
    pager: printing ? null : <Pager page={page} pages={pages} total={items.length} size={size} onChange={setPage} />,
  }
}
