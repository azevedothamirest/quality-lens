import { useState } from 'react'
import { Modal } from '../../components'
import type { Goals } from '../../core/types'

const GOAL_FIELDS: [keyof Goals, string][] = [['rejection', '% Rejeição máx.'], ['external', '% Bugs externos máx.'], ['firstPass', '1º ciclo de QA mín. %'], ['agingDays', 'Alerta de fila em teste (dias)']]

/** Metas de um time. Campo vazio = usa a meta geral. */
export function TeamGoalsModal({ name, base, value, onSave, onClose }: { name: string; base: Goals; value: Partial<Goals>; onSave: (v: Partial<Goals>) => void; onClose: () => void }) {
  const [v, setV] = useState<Partial<Goals>>(value)
  return (
    <Modal title={<>Metas do time {name}</>} size="sm" intro="Deixe em branco para usar a meta geral. Útil para um time novo, que ainda está ganhando ritmo." onClose={onClose} footer={close => (
        <>
          <button className="ghost" onClick={() => setV({})}>Usar metas gerais</button>
          <span className="grow" />
          <button className="ghost" onClick={() => close()}>Cancelar</button>
          <button className="pill" onClick={() => onSave(v)}>Salvar metas</button>
        </>
      )}>
      <div className="form-grid modal-body-plain">
        {GOAL_FIELDS.map(([k, l]) => (
          <label className="field" key={k}>
            <span className="mono">{l}</span>
            <input type="number" min={0} placeholder={`geral: ${base[k]}`} value={v[k] ?? ''}
              onChange={e => {
                const next = { ...v }
                if (e.target.value === '') delete next[k]
                else next[k] = Number(e.target.value)
                setV(next)
              }} />
          </label>
        ))}
      </div>
    </Modal>
  )
}
