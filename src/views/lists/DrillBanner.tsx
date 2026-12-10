import { useStore } from '../../state'
import { plural } from '../../core/text'

/** Faixa mostrada quando a lista veio de um alerta, com o filtro aplicado. */
export function DrillBanner() {
  const { drill, clearDrill, settings } = useStore()
  if (!drill) return null
  const parts = [
    drill.squad && (settings.squads[drill.squad] ?? drill.squad),
    drill.keys?.length && plural(drill.keys.length, 'item do alerta', 'itens do alerta'),
  ].filter(Boolean)
  return (
    <div className="drill">
      <span className="mono">Filtro do alerta</span> {parts.join(' · ')}
      <button className="link mono" onClick={clearDrill}>limpar ✕</button>
    </div>
  )
}
