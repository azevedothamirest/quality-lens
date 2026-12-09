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
