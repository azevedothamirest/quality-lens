import { useState } from 'react'
import { Card } from '../../../components'
import { INTEGRATIONS, type Integration } from './catalog'
import { ConnectGuide } from './ConnectGuide'
import { Logo } from './Logo'

/** Cartão com Jira, Trello e Azure DevOps: status de cada um e o guia para conectar. */
export function IntegrationsCard({ current, importedAt, onImport }: { current: string; importedAt: string; onImport: () => void }) {
  const [open, setOpen] = useState<Integration | null>(null)
  return (
    <Card title="Integrações" span={12}>
      <div className="integrations">
        {INTEGRATIONS.map(it => {
          const active = current === it.id
          return (
            <article key={it.id} className={active ? 'int-tile on' : 'int-tile'}>
              <header><Logo id={it.id} /><div><strong>{it.name}</strong><span className="muted small">{it.tagline}</span></div></header>
              <span className={`chip mono ${active ? 'ok-chip' : ''}`}>
                {active ? `em uso · ${new Date(importedAt).toLocaleDateString('pt-BR')}` : 'não conectado'}
              </span>
              <button className="ghost small" onClick={() => setOpen(it)}>{active ? 'Atualizar dados' : 'Como conectar'}</button>
            </article>
          )
        })}
      </div>
      {open && <ConnectGuide it={open} onClose={() => setOpen(null)} onImport={onImport} />}
    </Card>
  )
}
