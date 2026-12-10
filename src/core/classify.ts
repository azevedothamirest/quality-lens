import type { Goals, Issue, Kind, Priority, RawIssue, Rules, Settings, Stage } from './types'

export const defaultRules: Rules = {
  stages: {
    backlog: ['backlog', 'to do', 'a fazer', 'aberto', 'open', 'novo', 'new', 'refinamento', 'ready for development', 'pronto para desenvolver'],
    test: ['em teste', 'teste', 'testing', 'qa', 'in test', 'ready for qa', 'business review', 'homologação', 'homologacao'],
    done: ['concluído', 'concluido', 'done', 'closed', 'fechado', 'feito', 'resolvido', 'resolved', 'delivered', 'entregue', 'ready for deploy', 'aguardando deploy'],
    cancelled: ['cancelado', 'cancelled', 'canceled', 'descartado', "won't do", 'wont do'],
  },
  deliveryTypes: ['story', 'user story', 'história', 'historia', 'task', 'tarefa', 'improvement', 'melhoria', 'product backlog item', 'pbi', 'requirement', 'requisito'],
  externalBugTypes: ['bug', 'incident', 'incidente', 'defeito'],
  internalBugTypes: ['sub-bug', 'bug interno', 'subtask bug', 'correção', 'correcao'],
  internalBugLabels: ['bug-interno', 'internal-bug', 'reteste'],
}

export const defaultSettings: Settings = {
  squads: { GIR: 'Girassol', ORQ: 'Orquídea', LAV: 'Lavanda' },
  goals: { rejection: 20, external: 10, firstPass: 80, agingDays: 7 },
  teamGoals: {},
  milestones: [],
  rules: defaultRules,
}

const norm = (s: string) => s.trim().toLowerCase()

/** Status desconhecido cai em "dev": é o palpite menos danoso (não conta como entregue nem como parado). */
export function stageOf(status: string, rules: Rules): Stage {
  const s = norm(status)
  for (const stage of ['cancelled', 'done', 'test', 'backlog'] as const) {
    if (rules.stages[stage].includes(s)) return stage
  }
  return 'dev'
}

const PRIORITY: Record<string, Priority> = {
  highest: 'highest', critical: 'highest', 'crítica': 'highest', critica: 'highest', blocker: 'highest', bloqueante: 'highest',
  high: 'high', alta: 'high',
  medium: 'medium', 'média': 'medium', media: 'medium', normal: 'medium',
  low: 'low', baixa: 'low',
  lowest: 'lowest', nenhuma: 'lowest', trivial: 'lowest',
}
export const priorityOf = (p: string): Priority => PRIORITY[norm(p)] ?? 'medium'

export const isCritical = (p: Priority) => p === 'highest' || p === 'high'

export function kindOf(raw: RawIssue, rules: Rules): Kind {
  const t = norm(raw.type)
  const labels = (raw.labels ?? []).map(norm)
  if (rules.internalBugTypes.includes(t) || labels.some(l => rules.internalBugLabels.includes(l))) return 'internalBug'
  if (rules.externalBugTypes.includes(t)) return 'externalBug'
  if (rules.deliveryTypes.includes(t)) return 'delivery'
  return 'ignored'
}

/** Squad = prefixo da chave (GIR-123 → GIR). */
export const squadOf = (key: string) => key.split('-')[0].toUpperCase()

export function classify(raw: RawIssue, settings: Settings): Issue {
  const stage = stageOf(raw.status, settings.rules)
  return {
    key: raw.key.trim().toUpperCase(),
    squad: squadOf(raw.key),
    kind: kindOf(raw, settings.rules),
    title: raw.title,
    status: raw.status,
    stage,
    priority: priorityOf(raw.priority),
    created: raw.created,
    resolved: stage === 'done' ? raw.resolved ?? raw.created : undefined,
    parentKey: raw.parentKey?.toUpperCase() || undefined,
    epicKey: raw.epicKey?.toUpperCase() || undefined,
    testSince: stage === 'test' ? raw.testSince : undefined,
    components: (raw.components ?? []).filter(Boolean),
    testDays: raw.testDays,
    sprint: raw.sprint?.trim() || undefined,
    release: raw.release?.trim() || undefined,
  }
}

/** Metas de um time: as específicas dele por cima das gerais. */
export function goalsFor(s: Settings, squad?: string): Goals {
  const own = squad ? s.teamGoals[squad] : undefined
  if (!own) return s.goals
  const clean = Object.fromEntries(Object.entries(own).filter(([, v]) => typeof v === 'number' && !Number.isNaN(v)))
  return { ...s.goals, ...clean }
}

export const squadName = (code: string, s: Settings) => s.squads[code] ?? code
