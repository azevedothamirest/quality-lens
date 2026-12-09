import { useState } from 'react'
import { Modal } from '../../../components'
import type { Integration } from './catalog'
import { Logo } from './Logo'

/** Popup "Como conectar": passos, variáveis do .env, comando e como os dados são lidos. */
export function ConnectGuide({ it, onClose, onImport }: { it: Integration; onClose: () => void; onImport: () => void }) {
  const [copied, setCopied] = useState(false)
  const cmd = `npm run sync:${it.id}`
  return (
    <Modal title={<><Logo id={it.id} /> Conectar {it.name}</>} intro="A conexão roda na sua máquina por um comando, porque as credenciais não podem ficar no navegador. O resultado é um arquivo que você importa aqui." onClose={onClose} footer={close => (
        <>
          <span className="grow" />
          <button className="ghost" onClick={() => close()}>Fechar</button>
          <button className="pill" onClick={() => { close(); onImport() }}>Importar arquivo</button>
        </>
      )}>
      <div className="modal-body">
        <fieldset>
          <legend className="mono">Passo a passo</legend>
          <ol className="steps">
            {it.steps.map(s => <li key={s}>{s}</li>)}
            <li>
              Rode no terminal, na pasta do projeto:
              <div className="cmd">
                <code>{cmd}</code>
                <button className="link mono" onClick={async () => { await navigator.clipboard.writeText(cmd); setCopied(true) }}>{copied ? 'copiado ✓' : 'copiar'}</button>
              </div>
            </li>
            <li>Importe o arquivo <code>quality-lens-export.json</code> gerado.</li>
          </ol>
        </fieldset>
        <fieldset>
          <legend className="mono">Variáveis do .env</legend>
          <dl className="env-list">
            {it.env.map(e => (
              <div key={e.name}><dt><code>{e.name}</code>{e.optional && <span className="muted small"> · opcional</span>}</dt><dd className="muted small">{e.hint}</dd></div>
            ))}
          </dl>
          <legend className="mono" style={{ marginTop: 14 }}>Como os dados são lidos</legend>
          <ul className="small mapping">{it.mapping.map(m => <li key={m}>{m}</li>)}</ul>
        </fieldset>
      </div>
    </Modal>
  )
}
