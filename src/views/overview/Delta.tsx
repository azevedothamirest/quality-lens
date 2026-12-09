/** Variação contra o período anterior. `invert`: cair é bom (ex.: retrabalho). Sem `unit`, mostra número inteiro. */
export function Delta({ now, before, invert, unit = 'p.p.' }: { now: number | null; before: number | null; invert?: boolean; unit?: string }) {
  if (now === null || before === null) return <span className="muted">sem base anterior</span>
  const d = now - before
  if (Math.abs(d) < 0.05) return <span className="muted">estável vs anterior</span>
  const good = invert ? d < 0 : d > 0
  return <span className={good ? 'up' : 'down'}>{d > 0 ? '▲' : '▼'} {Math.abs(d).toLocaleString('pt-BR', { maximumFractionDigits: unit ? 1 : 0, minimumFractionDigits: unit ? 1 : 0 })}{unit && ` ${unit}`} vs anterior</span>
}
