/** Cores e estilos dos gráficos (Recharts não lê variáveis CSS em todas as props). */
export const chartColors = { lilac: '#a78bfa', green: '#22d760', warn: '#fbbf24', danger: '#f87171', muted: '#9b9b9b' }

export const tooltipStyle = { background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 12, color: 'var(--fg)' }

/** Props comuns dos eixos: sem traços, texto discreto. */
export const axisProps = { stroke: 'var(--muted)', tickLine: false, axisLine: false, fontSize: 12 } as const
