import { useState } from 'react'
import { Modal } from '../../components'
import { defaultSettings } from '../../core/classify'
import type { Rules } from '../../core/types'
import { ListField } from './ListField'

const STAGE_LABEL = { backlog: 'a fazer', test: 'em teste', done: 'concluído', cancelled: 'cancelado' } as const

/** Popup com as regras de leitura do Jira. Edita uma cópia; só grava ao salvar. */
export function RulesModal({ rules, onSave, onClose }: { rules: Rules; onSave: (r: Rules) => void; onClose: () => void }) {
  const [r, setR] = useState(rules)
  const set = <K extends keyof Rules>(k: K, v: Rules[K]) => setR({ ...r, [k]: v })
  return (
    <Modal title="Como ler o seu Jira" intro="Separe por vírgula; maiúsculas não importam. Status que não aparecem em nenhuma lista contam como “em desenvolvimento”." onClose={onClose} footer={close => (
        <>
          <button className="ghost" onClick={() => setR(defaultSettings.rules)}>Restaurar padrões</button>
          <span className="grow" />
          <button className="ghost" onClick={() => close()}>Cancelar</button>
          <button className="pill" onClick={() => onSave(r)}>Salvar regras</button>
        </>
      )}>
      <div className="modal-body">
        <fieldset>
          <legend className="mono">Tipos de item</legend>
          <ListField label="Entrega" value={r.deliveryTypes} onChange={v => set('deliveryTypes', v)} />
          <ListField label="Bug externo (produção)" value={r.externalBugTypes} onChange={v => set('externalBugTypes', v)} />
          <ListField label="Bug interno (achado no QA)" value={r.internalBugTypes} onChange={v => set('internalBugTypes', v)} />
          <ListField label="Etiquetas de bug interno" value={r.internalBugLabels} onChange={v => set('internalBugLabels', v)} />
        </fieldset>
        <fieldset>
          <legend className="mono">Status</legend>
          {(['backlog', 'test', 'done', 'cancelled'] as const).map(st => (
            <ListField key={st} label={STAGE_LABEL[st]} value={r.stages[st]} onChange={v => set('stages', { ...r.stages, [st]: v })} />
          ))}
        </fieldset>
      </div>
    </Modal>
  )
}
