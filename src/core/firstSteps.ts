import { squadName } from './classify'
import type { Insight } from './insights'
import { computeMetrics, fmtPct } from './metrics'
import type { Goals, Issue, MonthKey, Settings } from './types'

export interface FirstStep {
  id: 'team' | 'indicator' | 'alert' | 'goals'
  title: string
  detail: string
  /** Para onde o botão leva. */
  target: 'teams' | 'trend' | 'benchmark' | 'settings'
  cta: string
}

const INDICATORS = [
  { label: 'retrabalho', get: (m: ReturnType<typeof computeMetrics>) => m.rejection, goal: (g: Goals) => g.rejection, higher: false },
  { label: 'bugs em produção', get: (m: ReturnType<typeof computeMetrics>) => m.externalRate, goal: (g: Goals) => g.external, higher: false },
  { label: 'aprovadas no 1º ciclo', get: (m: ReturnType<typeof computeMetrics>) => m.firstPass, goal: (g: Goals) => g.firstPass, higher: true },
]

/**
 * Roteiro para quem acabou de chegar: o time que mais precisa de ajuda,
 * o indicador mais longe da meta, o alerta mais grave e combinar as metas.
 */
export function firstSteps(issues: Issue[], squads: string[], months: MonthKey[], settings: Settings, goals: Goals, insights: Insight[]): FirstStep[] {
  const steps: FirstStep[] = []

  const scored = squads
    .map(s => ({ s, m: computeMetrics(issues.filter(i => i.squad === s), months) }))
    .filter(x => x.m.score !== null)
    .sort((a, b) => a.m.score! - b.m.score!)
  if (scored.length > 1) {
    const w = scored[0]
    steps.push({ id: 'team', target: 'teams', cta: 'Ver times', title: `Converse primeiro com o time ${squadName(w.s, settings)}`, detail: `Tem a menor nota de qualidade (${w.m.score}). Entenda o contexto antes de propor mudanças.` })
  }

  const m = computeMetrics(issues, months)
  const gaps = INDICATORS.map(d => {
    const v = d.get(m)
    const goal = d.goal(goals)
    if (v === null || goal === 0) return null
    const gap = d.higher ? (goal - v) / goal : (v - goal) / goal
    return { d, v, goal, gap }
  }).filter((x): x is NonNullable<typeof x> => x !== null && x.gap > 0).sort((a, b) => b.gap - a.gap)
  if (gaps[0]) {
    const g = gaps[0]
    steps.push({ id: 'indicator', target: 'trend', cta: 'Ver tendência', title: `O indicador mais longe da meta é ${g.d.label}`, detail: `Está em ${fmtPct(g.v)} para uma meta de ${g.d.higher ? 'pelo menos' : 'até'} ${fmtPct(g.goal)}. Veja se já está melhorando ou piorando.` })
  }

  const alert = insights.find(i => i.tone === 'crit') ?? insights.find(i => i.tone === 'warn')
  if (alert) steps.push({ id: 'alert', target: 'benchmark', cta: 'Ver alertas', title: 'Leia o alerta mais grave', detail: alert.title })

  steps.push({ id: 'goals', target: 'settings', cta: 'Ajustar metas', title: 'Combine as metas com o time', detail: 'As metas padrão são um ponto de partida. Ajuste junto com o time para que os números façam sentido para todos.' })
  return steps
}
