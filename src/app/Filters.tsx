import { useStore } from '../state'
import { CopyLink } from './CopyLink'

/** Período e times. "Todas" limpa a seleção; clicar num time com todos ativos isola esse time. */
export function Filters() {
  const { periodGroups, period, setPeriodId, allSquads, squads, setSquads, settings, data } = useStore()
  const all = squads.length === allSquads.length
  const toggle = (s: string) => {
    if (all) return setSquads([s])
    setSquads(squads.includes(s) ? squads.filter(x => x !== s) : [...squads, s])
  }
  return (
    <div className="filters no-print">
      <select value={period.id} onChange={e => setPeriodId(e.target.value)} aria-label="Período">
        {periodGroups.map(g => (
          <optgroup key={g.year} label={g.year}>
            {g.options.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
          </optgroup>
        ))}
      </select>
      <div className="chips">
        <button className={all ? 'chip on' : 'chip'} onClick={() => setSquads([])}>Todas</button>
        {allSquads.map(s => (
          <button key={s} className={!all && squads.includes(s) ? 'chip on' : 'chip'} onClick={() => toggle(s)}>{settings.squads[s] ?? s}</button>
        ))}
      </div>
      {data.source === 'demo' && <span className="chip mono warn-chip">dados de demonstração</span>}
      <span className="grow" />
      <CopyLink />
    </div>
  )
}
