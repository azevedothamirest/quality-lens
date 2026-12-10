import type { ReactNode } from 'react'
import { useStore } from '../state'
import { sectionOf } from './nav'

/** Sub-abas do tópico atual. `actions` aparece à direita (ex.: Apresentar, em Relatórios). */
export function SubNav({ actions }: { actions?: ReactNode }) {
  const { view, go } = useStore()
  const section = sectionOf(view)
  if (!section) return null
  return (
    <div className="subnav no-print">
      <div className="subtabs" role="tablist" aria-label={section.label}>
        {section.views.map(v => (
          <button key={v.id} role="tab" aria-selected={view === v.id} className={view === v.id ? 'on' : ''} onClick={() => go(v.id)}>{v.label}</button>
        ))}
      </div>
      {actions}
    </div>
  )
}
