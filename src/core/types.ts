/** Etapas genéricas do fluxo, na ordem. */
export type Stage = 'backlog' | 'dev' | 'test' | 'done' | 'cancelled'
export type Priority = 'highest' | 'high' | 'medium' | 'low' | 'lowest'
/** O que o item representa para a qualidade. */
export type Kind = 'delivery' | 'internalBug' | 'externalBug' | 'ignored'

/** Item já normalizado — independente da ferramenta de origem (Jira, CSV, demo). */
export interface Issue {
  key: string
  squad: string
  kind: Kind
  title: string
  status: string
  stage: Stage
  priority: Priority
  created: string // ISO
  resolved?: string // ISO; só quando stage === 'done'
  /** Chave da entrega ligada (bug interno → entrega; bug externo → entrega/épico de origem). */
  parentKey?: string
  epicKey?: string
  /** Quando entrou na etapa de teste pela última vez (para aging). */
  testSince?: string
  /** Componentes/módulos do produto (para o mapa de calor). */
  components: string[]
  /** Dias somados na etapa de teste (entregas concluídas). */
  testDays?: number
  /** Sprint (ou iteração) em que o item foi feito. */
  sprint?: string
  /** Versão em que o item foi lançado. */
  release?: string
}

/** Linha crua vinda da importação, antes de classificar. */
export interface RawIssue {
  key: string
  type: string
  title: string
  status: string
  priority: string
  created: string
  resolved?: string
  parentKey?: string
  epicKey?: string
  labels?: string[]
  testSince?: string
  components?: string[]
  testDays?: number
  sprint?: string
  release?: string
}

export interface Goals {
  rejection: number // % máx. de bugs internos / entregas
  external: number // % máx. de bugs externos / entregas
  firstPass: number // % mín. aprovado no 1º ciclo
  agingDays: number
}

export interface Rules {
  stages: Record<Exclude<Stage, 'dev'>, string[]> // dev = fallback
  deliveryTypes: string[]
  externalBugTypes: string[]
  internalBugTypes: string[]
  /** Labels que tornam qualquer item um bug interno (ex.: "bug-interno"). */
  internalBugLabels: string[]
}

export interface Milestone {
  id: string
  month: MonthKey
  label: string
}

export interface Settings {
  squads: Record<string, string> // prefixo → nome
  goals: Goals
  /** Metas específicas por time; o que ficar vazio usa a meta geral. */
  teamGoals: Record<string, Partial<Goals>>
  /** Eventos anotados na linha do tempo. */
  milestones: Milestone[]
  rules: Rules
}

/** Mês no formato YYYY-MM. */
export type MonthKey = string

/** De onde vieram os dados carregados. */
export type Source = 'demo' | 'csv' | 'jira' | 'trello' | 'azure'
