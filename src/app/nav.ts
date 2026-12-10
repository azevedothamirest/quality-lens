import type { View } from '../state'

export interface Section {
  id: string
  label: string
  /** Sub-abas; a primeira é aberta ao clicar no tópico. */
  views: { id: View; label: string }[]
}

/** Menu principal: tópicos no topo, sub-abas logo abaixo. Ajustes fica na engrenagem. */
export const SECTIONS: Section[] = [
  {
    id: 'panel',
    label: 'Painel',
    views: [
      { id: 'overview', label: 'Visão geral' },
      { id: 'trend', label: 'Tendência' },
      { id: 'start', label: 'Primeiros passos' },
    ],
  },
  {
    id: 'quality',
    label: 'Qualidade',
    views: [
      { id: 'benchmark', label: 'Alertas' },
      { id: 'bugs', label: 'Ocorrências' },
      { id: 'teams', label: 'Times' },
    ],
  },
  {
    id: 'delivery',
    label: 'Entregas',
    views: [
      { id: 'flow', label: 'Fluxo' },
      { id: 'deliveries', label: 'Entregas' },
      { id: 'cycles', label: 'Sprints e versões' },
    ],
  },
  {
    id: 'reports',
    label: 'Relatórios',
    views: [
      { id: 'report', label: 'Relatório do período' },
      { id: 'compare', label: 'Comparar períodos' },
    ],
  },
]

export const sectionOf = (v: View) => SECTIONS.find(s => s.views.some(x => x.id === v))
