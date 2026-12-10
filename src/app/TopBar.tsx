import { useStore, useTheme } from '../state'
import { sectionOf, SECTIONS } from './nav'

export function TopBar() {
  const { view, go } = useStore()
  const { theme, toggle } = useTheme()
  const current = sectionOf(view)
  return (
    <header className="topbar no-print">
      <button className="brand mono" onClick={() => go('overview')}><span className="dot" /> Quality Lens</button>
      <nav aria-label="Tópicos">
        {SECTIONS.map(s => (
          <button key={s.id} className={current?.id === s.id ? 'on' : ''} aria-current={current?.id === s.id ? 'page' : undefined} onClick={() => go(s.views[0].id)}>{s.label}</button>
        ))}
      </nav>
      <button className={view === 'settings' ? 'ghost icon on' : 'ghost icon'} onClick={() => go('settings')} aria-label="Ajustes" title="Ajustes">⚙</button>
      <button className="ghost icon mono" onClick={toggle} aria-label="Alternar tema" title="Alternar tema">{theme === 'dark' ? '☀' : '☾'}</button>
    </header>
  )
}
