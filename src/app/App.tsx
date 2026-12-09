import { useState, type ComponentType } from 'react'
import { StoreProvider, useStore, type View } from '../state'
import { Alerts } from '../views/alerts/Alerts'
import { Flow } from '../views/flow/Flow'
import { Bugs } from '../views/lists/Bugs'
import { Deliveries } from '../views/lists/Deliveries'
import { Overview } from '../views/overview/Overview'
import type { PresentConfig } from '../views/presentation/config'
import { Presentation } from '../views/presentation/Presentation'
import { PresentSetup } from '../views/presentation/PresentSetup'
import { Report } from '../views/report/Report'
import { Settings } from '../views/settings/Settings'
import { Filters } from './Filters'
import { Footer } from './Footer'
import { TopBar } from './TopBar'

const SCREENS: Record<View, ComponentType> = {
  overview: Overview,
  benchmark: Alerts,
  flow: Flow,
  deliveries: Deliveries,
  bugs: Bugs,
  report: Report,
  settings: Settings,
}

/** Telas com filtro de período e times no topo (Relatórios e Ajustes têm os seus). */
const WITH_FILTERS = new Set<View>(['overview', 'benchmark', 'flow', 'deliveries', 'bugs'])

function Shell() {
  const { view } = useStore()
  const [setupOpen, setSetupOpen] = useState(false)
  const [presenting, setPresenting] = useState<PresentConfig | null>(null)
  if (presenting) return <Presentation config={presenting} onExit={() => setPresenting(null)} />
  const Screen = SCREENS[view]
  return (
    <div className="app">
      <TopBar onPresent={() => setSetupOpen(true)} />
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
