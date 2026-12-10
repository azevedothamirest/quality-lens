import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { classify } from '../core/classify'
import { demoIssues } from '../core/demo'
import type { Drill } from '../core/insights'
import { currentMonth, kindOf, monthOf, parsePeriod, periodsOfKind } from '../core/period'
import type { Settings } from '../core/types'
import { StoreContext, type Store } from './context'
import { erase, load, loadSettings, save, STORAGE_KEYS, type StoredData } from './storage'
import { buildHash, parseHash, type View } from './url'

const demoData = (): StoredData => ({ raw: demoIssues(), source: 'demo', importedAt: new Date().toISOString() })

export function StoreProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(() => parseHash(location.hash))
  const [data, setData] = useState<StoredData>(() => {
    // A demonstração é sempre gerada de novo: datas atuais e campos novos sem limpar o navegador.
    const saved = load(STORAGE_KEYS.data, demoData)
    return saved.source === 'demo' ? demoData() : saved
  })
  const [settings, setSettingsState] = useState<Settings>(loadSettings)
  const [view, setView] = useState<View>(initial.view)
  const [drill, setDrill] = useState<Drill | null>(null)
  const [periodChoice, setPeriodId] = useState(() => initial.period ?? currentMonth().slice(0, 4))
  const [squadChoice, setSquads] = useState<string[]>(initial.teams)

  const issues = useMemo(() => data.raw.map(r => classify(r, settings)).filter(i => i.kind !== 'ignored'), [data, settings])
  const allSquads = useMemo(() => [...new Set(issues.map(i => i.squad))].sort(), [issues])
  const months = useMemo(() => [...new Set(issues.map(monthOf))].sort(), [issues])

  // Período que não existe nos dados cai no ano mais recente; time que sumiu sai do filtro.
  const known = periodsOfKind(kindOf(periodChoice), months).some(p => p.id === periodChoice)
  const periodId = known || !months.length ? periodChoice : months.at(-1)!.slice(0, 4)
  const squads = squadChoice.length ? squadChoice.filter(s => allSquads.includes(s)) : allSquads

  useEffect(() => save(STORAGE_KEYS.data, data), [data])

  // A URL espelha a tela, sem criar entrada no histórico a cada filtro.
  useEffect(() => {
    const h = buildHash({ view, period: periodId, teams: squadChoice })
    if (location.hash !== h) history.replaceState(null, '', h)
  }, [view, periodId, squadChoice])

  // Voltar/avançar do navegador e links colados na barra de endereço.
  useEffect(() => {
    const onNavigate = () => {
      const h = parseHash(location.hash)
      setView(h.view)
      if (h.period) setPeriodId(h.period)
      setSquads(h.teams)
    }
    addEventListener('hashchange', onNavigate)
    addEventListener('popstate', onNavigate)
    return () => {
      removeEventListener('hashchange', onNavigate)
      removeEventListener('popstate', onNavigate)
    }
  }, [])

  const go: Store['go'] = (v, d) => {
    setDrill(d ?? null)
    history.pushState(null, '', buildHash({ view: v, period: periodId, teams: squadChoice }))
    setView(v)
    scrollTo({ top: 0 })
  }

  const value: Store = {
    issues,
    data,
    settings,
    setSettings: s => {
      setSettingsState(s)
      save(STORAGE_KEYS.settings, s)
    },
    replaceData: (raw, source) => setData({ raw, source, importedAt: new Date().toISOString() }),
    eraseAll: () => {
      erase()
      setData(demoData())
      setSettingsState(loadSettings())
      setSquads([])
    },
    allSquads,
    squads,
    setSquads,
    period: parsePeriod(periodId),
    setPeriodId,
    months,
    view,
    go,
    openDrill: d => go(d.kind === 'delivery' ? 'deliveries' : 'bugs', d),
    drill,
    clearDrill: () => setDrill(null),
  }
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
