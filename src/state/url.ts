/** Telas do app. O id aparece na URL (#overview, #bugs…), então não deve mudar. */
export type View = 'overview' | 'trend' | 'start' | 'benchmark' | 'bugs' | 'teams' | 'flow' | 'cycles' | 'deliveries' | 'report' | 'compare' | 'settings'

export const VIEWS: readonly View[] = ['overview', 'trend', 'start', 'benchmark', 'bugs', 'teams', 'flow', 'cycles', 'deliveries', 'report', 'compare', 'settings']

export interface UrlState {
  view: View
  period?: string
  teams: string[]
}

/** Lê o estado compartilhável da URL: #visao?periodo=2026-Q4&times=GIR,LAV */
export function parseHash(hash: string): UrlState {
  const [v, q = ''] = hash.replace(/^#/, '').split('?')
  const params = new URLSearchParams(q)
  return {
    view: VIEWS.includes(v as View) ? (v as View) : 'overview',
    period: params.get('periodo') ?? undefined,
    teams: params.get('times')?.split(',').filter(Boolean) ?? [],
  }
}

export function buildHash({ view, period, teams }: UrlState) {
  const params = new URLSearchParams()
  if (period) params.set('periodo', period)
  if (teams.length) params.set('times', teams.join(','))
  const q = params.toString().replace(/%2C/g, ',')
  return `#${view}${q ? `?${q}` : ''}`
}
