import type { Rules } from '../../core/types'

/** Resumo exibido no cartão "Como ler o seu Jira": rótulo e de onde vêm os nomes. */
export const SUMMARY: [string, (r: Rules) => string[]][] = [
  ['Entregas', r => r.deliveryTypes],
  ['Bugs externos', r => r.externalBugTypes],
  ['Bugs internos', r => [...r.internalBugTypes, ...r.internalBugLabels]],
  ['Status de teste', r => r.stages.test],
  ['Status concluído', r => r.stages.done],
  ['Status cancelado', r => r.stages.cancelled],
]
