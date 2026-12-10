import { useState, type ComponentType } from 'react'
import { StoreProvider, useStore, type View } from '../state'
import { Alerts } from '../views/alerts/Alerts'
import { Teams } from '../views/alerts/Teams'
import { Flow } from '../views/flow/Flow'
import { Compare } from '../views/compare/Compare'
import { Bugs } from '../views/lists/Bugs'
import { Deliveries } from '../views/lists/Deliveries'
import { Overview } from '../views/overview/Overview'
import type { PresentConfig } from '../views/presentation/config'
import { Presentation } from '../views/presentation/Presentation'
import { PresentSetup } from '../views/presentation/PresentSetup'
import { Report } from '../views/report/Report'
import { Cycles } from '../views/cycles/Cycles'
import { FirstSteps } from '../views/overview/FirstSteps'
import { Settings } from '../views/settings/Settings'
import { Trend } from '../views/trend/Trend'
import { Filters } from './Filters'
import { Footer } from './Footer'
import { sectionOf } from './nav'
import { SubNav } from './SubNav'
import { TopBar } from './TopBar'

const SCREENS: Record<View, ComponentType> = {
  overview: Overview,
  trend: Trend,
  start: FirstSteps,
  cycles: Cycles,
  benchmark: Alerts,
  flow: Flow,
  deliveries: Deliveries,
  bugs: Bugs,
  teams: Teams,
  report: Report,
  compare: Compare,
  settings: Settings,
}

/** Telas com filtro de período e times no topo (Relatórios e Ajustes têm os seus). */
const WITH_FILTERS = new Set<View>(['overview', 'trend', 'start', 'benchmark', 'bugs', 'teams', 'flow', 'deliveries'])

function Shell() {
  const { view } = useStore()
  const [setupOpen, setSetupOpen] = useState(false)
  const [presenting, setPresenting] = useState<PresentConfig | null>(null)
  if (presenting) return <Presentation config={presenting} onExit={() => setPresenting(null)} />
  const Screen = SCREENS[view]
  return (
    <div className="app">
      <TopBar />
      <SubNav actions={sectionOf(view)?.id === 'reports' ? <button className="pill small-pill" onClick={() => setSetupOpen(true)}>Apresentar</button> : undefined} />
      {WITH_FILTERS.has(view) && <Filters />}
      {setupOpen && <PresentSetup onClose={() => setSetupOpen(false)} onStart={c => { setSetupOpen(false); setPresenting(c) }} />}
      <main><Screen /></main>
      <Footer />
    </div>
  )
}

export function App() {
  return <StoreProvider><Shell /></StoreProvider>
}
