import { useEffect, useState } from 'react'

export const PAGE_SIZE = 10

/** true enquanto o navegador imprime: o relatório em PDF sai completo, sem paginação. */
function usePrinting() {
  const [printing, setPrinting] = useState(false)
  useEffect(() => {
    const on = () => setPrinting(true)
    const off = () => setPrinting(false)
    addEventListener('beforeprint', on)
    addEventListener('afterprint', off)
    return () => {
      removeEventListener('beforeprint', on)
      removeEventListener('afterprint', off)
    }
  }, [])
  return printing
}

/**
 * Pagina qualquer lista. Volta para a página 1 quando a lista muda de tamanho (filtro novo)
 * e nunca fica numa página que deixou de existir.
 */
export function usePaged<T>(items: T[], size = PAGE_SIZE) {
  const printing = usePrinting()
  const [page, setPage] = useState(0)
  const pages = Math.max(1, Math.ceil(items.length / size))
  useEffect(() => setPage(0), [items.length])
  const current = Math.min(page, pages - 1)
  return {
    items: printing ? items : items.slice(current * size, current * size + size),
    pager: printing ? null : <Pager page={current} pages={pages} total={items.length} size={size} onChange={setPage} />,
  }
}

export function Pager({ page, pages, total, size, onChange }: { page: number; pages: number; total: number; size: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null
  const from = page * size + 1
  const to = Math.min(total, from + size - 1)
  // Janela de até 5 números ao redor da página atual.
  const start = Math.max(0, Math.min(page - 2, pages - 5))
  const nums = Array.from({ length: Math.min(5, pages) }, (_, k) => start + k)
  return (
    <nav className="pager no-print" aria-label="Paginação">
      <span className="muted small">{from}–{to} de {total}</span>
      <div className="pager-btns">
        <button onClick={() => onChange(page - 1)} disabled={page === 0} aria-label="Página anterior">‹</button>
        {nums.map(n => (
          <button key={n} className={n === page ? 'on' : ''} aria-current={n === page ? 'page' : undefined} onClick={() => onChange(n)}>{n + 1}</button>
        ))}
        <button onClick={() => onChange(page + 1)} disabled={page >= pages - 1} aria-label="Próxima página">›</button>
      </div>
    </nav>
  )
}
