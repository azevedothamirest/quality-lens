import { useStore, useTheme } from '../state'
import { NAV } from './nav'

export function TopBar({ onPresent }: { onPresent: () => void }) {
  const { view, go } = useStore()
  const { theme, toggle } = useTheme()
  return (
    <header className="topbar no-print">
      <button className="brand mono" onClick={() => go('overview')}><span className="dot" /> Quality Lens</button>
      <nav>
        {NAV.map(n => <button key={n.id} className={view === n.id ? 'on' : ''} onClick={() => go(n.id)}>{n.label}</button>)}
      </nav>
      <button className="pill small-pill" onClick={onPresent}>Apresentar</button>
      <button className="ghost mono" onClick={toggle} aria-label="Alternar tema">{theme === 'dark' ? '☀' : '☾'}</button>
    </header>
  )
}
