import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { classify, defaultSettings } from './core/classify'
import { demoIssues } from './core/demo'
import { monthOf, parsePeriod, periodOptions, type Period } from './core/period'
import type { Issue, RawIssue, Settings } from './core/types'
import type { Drill } from './core/insights'

const KEY_DATA = 'quality-lens:data'
const KEY_SETTINGS = 'quality-lens:settings'

interface Stored { raw: RawIssue[]; source: 'demo' | 'csv' | 'jira' | 'trello' | 'azure'; importedAt: string }

function load<T>(key: string, fallback: () => T): T {
  try {
    const v = localStorage.getItem(key)
    return v ? (JSON.parse(v) as T) : fallback()
  } catch {
    return fallback()
  }
}

/** Mescla configurações salvas com os padrões (novos campos de versões futuras não quebram). */
function loadSettings(): Settings {
  const s = load<Partial<Settings>>(KEY_SETTINGS, () => ({}))
  return {
    squads: s.squads ?? defaultSettings.squads,
    goals: { ...defaultSettings.goals, ...s.goals },
    teamGoals: s.teamGoals ?? {},
    milestones: s.milestones ?? [],
    rules: { ...defaultSettings.rules, ...s.rules, stages: { ...defaultSettings.rules.stages, ...s.rules?.stages } },
  }
}

export type View = 'overview' | 'benchmark' | 'flow' | 'deliveries' | 'bugs' | 'report' | 'settings'
const VIEWS: View[] = ['overview', 'benchmark', 'flow', 'deliveries', 'bugs', 'report', 'settings']

/** Estado compartilhável na URL: #visao?periodo=2026-Q4&times=GIR,LAV */
function readHash() {
  const [v, q = ''] = location.hash.slice(1).split('?')
  const params = new URLSearchParams(q)
  return {
    view: (VIEWS.includes(v as View) ? v : 'overview') as View,
    period: params.get('periodo') ?? undefined,
    teams: params.get('times')?.split(',').filter(Boolean) ?? [],
  }
}

export function buildHash(view: View, period: string, teams: string[]) {
  const params = new URLSearchParams({ periodo: period })
  if (teams.length) params.set('times', teams.join(','))
  return `#${view}?${params.toString().replace(/%2C/g, ',')}`
}

interface Ctx {
  issues: Issue[]
  data: Stored
  settings: Settings
  setSettings: (s: Settings) => void
  replaceData: (raw: RawIssue[], source: Stored['source']) => void
  allSquads: string[]
  squads: string[]
  setSquads: (s: string[]) => void
  period: Period
  setPeriodId: (id: string) => void
  options: ReturnType<typeof periodOptions>
  view: View
  go: (v: View, drill?: Drill) => void
  drill: Drill | null
  clearDrill: () => void
}

const StoreCtx = createContext<Ctx | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Stored>(() => load(KEY_DATA, () => ({ raw: demoIssues(), source: 'demo', importedAt: new Date().toISOString() })))
  const [settings, setSettingsState] = useState<Settings>(loadSettings)
  const [view, setView] = useState<View>(() => readHash().view)
  const [drill, setDrill] = useState<Drill | null>(null)

  const issues = useMemo(() => data.raw.map(r => classify(r, settings)).filter(i => i.kind !== 'ignored'), [data, settings])
  const allSquads = useMemo(() => [...new Set(issues.map(i => i.squad))].sort(), [issues])
  const months = useMemo(() => [...new Set(issues.map(monthOf))].sort(), [issues])
  const options = useMemo(() => periodOptions(months), [months])

  const [periodId, setPeriodId] = useState<string>(() => readHash().period ?? String(new Date().getFullYear()))
  const [squadSel, setSquads] = useState<string[]>(() => readHash().teams)
  const squads = squadSel.length ? squadSel.filter(s => allSquads.includes(s)) : allSquads

  // Se o período escolhido não existir nos dados, cai no ano mais recente.
  useEffect(() => {
    const ids = options.flatMap(g => g.options.map(o => o.id))
    if (ids.length && !ids.includes(periodId)) setPeriodId(options[0].year)
  }, [options, periodId])

  useEffect(() => { localStorage.setItem(KEY_DATA, JSON.stringify(data)) }, [data])
  // Mantém a URL igual ao que está na tela, sem criar entradas no histórico a cada filtro.
  useEffect(() => {
    const h = buildHash(view, periodId, squadSel)
    if (location.hash !== h) history.replaceState(null, '', h)
  }, [view, periodId, squadSel])
  useEffect(() => {
    const onHash = () => {
      // também cobre voltar/avançar do navegador
      const h = readHash()
      setView(h.view)
      if (h.period) setPeriodId(h.period)
      setSquads(h.teams)
    }
    addEventListener('hashchange', onHash)
    addEventListener('popstate', onHash)
    return () => {
      removeEventListener('hashchange', onHash)
      removeEventListener('popstate', onHash)
    }
  }, [])

  const value: Ctx = {
    issues,
    data,
    settings,
    setSettings: s => {
      setSettingsState(s)
      localStorage.setItem(KEY_SETTINGS, JSON.stringify(s))
    },
    replaceData: (raw, source) => setData({ raw, source, importedAt: new Date().toISOString() }),
    allSquads,
    squads,
    setSquads,
    period: parsePeriod(periodId),
    setPeriodId,
    options,
    view,
    go: (v, d) => {
      setDrill(d ?? null)
      history.pushState(null, '', buildHash(v, periodId, squadSel))
      setView(v)
      scrollTo({ top: 0 })
    },
    drill,
    clearDrill: () => setDrill(null),
  }
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const c = useContext(StoreCtx)
  if (!c) throw new Error('useStore fora do StoreProvider')
  return c
}

/** Issues das squads selecionadas. */
export function useScoped() {
  const { issues, squads } = useStore()
  return useMemo(() => issues.filter(i => squads.includes(i.squad)), [issues, squads])
}
