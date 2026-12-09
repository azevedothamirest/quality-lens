import { useState } from 'react'
import { Modal } from '../../components'
import { useStore } from '../../state'
import { loadSavedConfig, saveConfig, SLIDES, toggle, type PresentConfig } from './config'

/** Popup para escolher o que apresentar. Lembra a última escolha de título, slides e tempo. */
export function PresentSetup({ onStart, onClose }: { onStart: (c: PresentConfig) => void; onClose: () => void }) {
  const { periodGroups, period, squads, allSquads, settings } = useStore()
  const [c, setC] = useState<PresentConfig>(() => {
    const saved = loadSavedConfig()
    return {
      title: saved.title ?? 'Retrospectiva de qualidade',
      periodId: period.id,
      teams: squads.length === allSquads.length ? [] : squads,
      slides: saved.slides?.length ? saved.slides : SLIDES.map(x => x.id),
      autoSeconds: saved.autoSeconds ?? 0,
    }
  })
  const start = () => {
    saveConfig(c)
    onStart({ ...c, slides: SLIDES.map(x => x.id).filter(id => c.slides.includes(id)) })
  }
  return (
    <Modal title="Configurar apresentação" onClose={onClose} footer={close => (
        <>
          <span className="muted small">{c.slides.length} slide{c.slides.length === 1 ? '' : 's'} · setas para navegar · Esc para sair</span>
          <span className="grow" />
          <button className="ghost" onClick={() => close()}>Cancelar</button>
          <button className="pill" disabled={!c.slides.length} onClick={start}>Começar</button>
        </>
      )}>
      <div className="modal-body">
        <fieldset>
          <legend className="mono">Conteúdo</legend>
          <label className="field">
            <span className="mono">Título da capa</span>
            <input value={c.title} maxLength={60} onChange={e => setC({ ...c, title: e.target.value })} />
          </label>
          <label className="field">
            <span className="mono">Período</span>
            <select value={c.periodId} onChange={e => setC({ ...c, periodId: e.target.value })}>
              {periodGroups.map(g => (
                <optgroup key={g.year} label={g.year}>
                  {g.options.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <div className="field">
            <span className="mono">Times · nenhum marcado = todos</span>
            <div className="check-list">
              {allSquads.map(t => (
                <label key={t} className="check"><input type="checkbox" checked={c.teams.includes(t)} onChange={() => setC({ ...c, teams: toggle(c.teams, t) })} /> {settings.squads[t] ?? t}</label>
              ))}
            </div>
          </div>
          <label className="field">
            <span className="mono">Passar sozinho</span>
            <select value={c.autoSeconds} onChange={e => setC({ ...c, autoSeconds: Number(e.target.value) })}>
              <option value={0}>Não, eu passo os slides</option>
              {[10, 15, 30, 60].map(n => <option key={n} value={n}>A cada {n} segundos</option>)}
            </select>
          </label>
        </fieldset>
        <fieldset>
          <legend className="mono">Slides</legend>
          <div className="check-list column">
            {SLIDES.map(x => (
              <label key={x.id} className="check"><input type="checkbox" checked={c.slides.includes(x.id)} onChange={() => setC({ ...c, slides: toggle(c.slides, x.id) })} /> {x.label}</label>
            ))}
          </div>
          <div className="row">
            <button className="link mono" onClick={() => setC({ ...c, slides: SLIDES.map(x => x.id) })}>marcar todos</button>
          </div>
        </fieldset>
      </div>
    </Modal>
  )
}
