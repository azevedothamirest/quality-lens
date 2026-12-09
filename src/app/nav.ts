import type { View } from '../state'

/** Menu principal, na ordem em que aparece. */
export const NAV: { id: View; label: string }[] = [
  { id: 'overview', label: 'Visão geral' },
  { id: 'benchmark', label: 'Alertas' },
  { id: 'flow', label: 'Fluxo' },
  { id: 'deliveries', label: 'Entregas' },
  { id: 'bugs', label: 'Ocorrências' },
  { id: 'report', label: 'Relatórios' },
  { id: 'settings', label: 'Ajustes' },
]
