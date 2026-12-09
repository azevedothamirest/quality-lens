import { useEffect, useState } from 'react'
import { StoreProvider, useStore, type View } from './store'
import Overview from './views/Overview'
import Benchmark from './views/Benchmark'
import Flow from './views/Flow'
import { Bugs, Deliveries } from './views/Lists'
import Report from './views/Report'
import Settings from './views/Settings'
import Presentation, { PresentSetup, type PresentConfig } from './views/Presentation'

const NAV: { id: View; label: string }[] = [
  { id: 'overview', label: 'Visão geral' },
  { id: 'benchmark', label: 'Alertas' },
  { id: 'flow', label: 'Fluxo' },
  { id: 'deliveries', label: 'Entregas' },
  { id: 'bugs', label: 'Ocorrências' },
  { id: 'report', label: 'Relatórios' },
  { id: 'settings', label: 'Ajustes' },
]

function CopyLink() {
  const [done, setDone] = useState(false)
  return (
    <button className="ghost small" onClick={async () => {
      await navigator.clipboard.writeText(location.href)
      setDone(true)
      setTimeout(() => setDone(false), 2000)
    }}>{done ? 'Link copiado ✓' : 'Copiar link desta visão'}</button>
  )
}

function Shell() {
  const { view, go, options, period, setPeriodId, allSquads, squads, setSquads, settings, data } = useStore()
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    (localStorage.getItem('quality-lens:theme') as 'dark' | 'light') ?? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'))
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('quality-lens:theme', theme)
  }, [theme])

  const [setup, setSetup] = useState(false)
  const [presenting, setPresenting] = useState<PresentConfig | null>(null)
  if (presenting) return <Presentation config={presenting} onExit={() => setPresenting(null)} />
  const showFilters = view !== 'settings' && view !== 'report'
  const all = squads.length === allSquads.length

  return (
    <div className="app">
      <header className="topbar no-print">
        <button className="brand mono" onClick={() => go('overview')}><span className="dot" /> Quality Lens</button>
        <nav>
          {NAV.map(n => <button key={n.id} className={view === n.id ? 'on' : ''} onClick={() => go(n.id)}>{n.label}</button>)}
        </nav>
        <button className="pill small-pill" onClick={() => setSetup(true)}>Apresentar</button>
        <button className="ghost mono" onClick={() => setTheme(t => (t === 'dark' ? 'light' : 'dark'))} aria-label="Alternar tema">{theme === 'dark' ? '☀' : '☾'}</button>
      </header>

      {showFilters && (
        <div className="filters no-print">
          <select value={period.id} onChange={e => setPeriodId(e.target.value)} aria-label="Período">
            {options.map(g => (
              <optgroup key={g.year} label={g.year}>
                {g.options.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
              </optgroup>
            ))}
          </select>
          <div className="chips">
            <button className={all ? 'chip on' : 'chip'} onClick={() => setSquads([])}>Todas</button>
            {allSquads.map(s => {
              const on = !all && squads.includes(s)
              return (
                <button key={s} className={on ? 'chip on' : 'chip'} onClick={() => setSquads(all ? [s] : on ? squads.filter(x => x !== s) : [...squads, s])}>
                  {settings.squads[s] ?? s}
                </button>
              )
            })}
          </div>
          {data.source === 'demo' && <span className="chip mono warn-chip">dados de demonstração</span>}
          <span className="grow" />
          <CopyLink />
        </div>
      )}

      {setup && <PresentSetup onClose={() => setSetup(false)} onStart={c => { setSetup(false); setPresenting(c) }} />}
      <main>
        {view === 'overview' && <Overview />}
        {view === 'benchmark' && <Benchmark />}
        {view === 'flow' && <Flow />}
        {view === 'deliveries' && <Deliveries />}
        {view === 'bugs' && <Bugs />}
        {view === 'report' && <Report />}
        {view === 'settings' && <Settings />}
      </main>

      <footer className="mono no-print">
        <span>Quality Lens · seus dados ficam no seu navegador · <a href="https://github.com/azevedothamirest/quality-lens/blob/main/LICENSE" target="_blank" rel="noreferrer">licença MIT</a></span>
        <a href="https://instagram.com/qa.thami" target="_blank" rel="noreferrer">por @qa.thami</a>
      </footer>
    </div>
  )
}

export default function App() {
  return <StoreProvider><Shell /></StoreProvider>
}
