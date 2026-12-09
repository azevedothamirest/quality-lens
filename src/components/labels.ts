import type { Tone } from '../core/insights'
import type { Issue, Priority, Source, Stage } from '../core/types'

/** Textos exibidos na interface para cada valor interno. */
export const STAGE_LABEL: Record<Stage, string> = { backlog: 'A fazer', dev: 'Em desenvolvimento', test: 'Em teste', done: 'Concluído', cancelled: 'Cancelado' }

export const PRIORITY_LABEL: Record<Priority, string> = { highest: 'Crítica', high: 'Alta', medium: 'Média', low: 'Baixa', lowest: 'Mínima' }

export const KIND_LABEL: Record<Issue['kind'], string> = { delivery: 'Entrega', internalBug: 'Bug interno', externalBug: 'Bug externo', ignored: '' }

export const TONE_ICON: Record<Tone, string> = { crit: '●', warn: '▲', ok: '✓' }

export const SOURCE_LABEL: Record<Source, string> = { demo: 'dados de demonstração', csv: 'CSV importado', jira: 'Jira', trello: 'Trello', azure: 'Azure DevOps' }

/** "1 time", "3 times". */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
