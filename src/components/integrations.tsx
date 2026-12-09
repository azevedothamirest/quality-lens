import { useEffect, useRef, useState } from 'react'
import { Card } from './ui'

export type SourceId = 'jira' | 'trello' | 'azure'

interface Integration {
  id: SourceId
  name: string
  tagline: string
  steps: string[]
  env: { name: string; hint: string; optional?: boolean }[]
  mapping: string[]
}

export const INTEGRATIONS: Integration[] = [
  {
    id: 'jira',
    name: 'Jira',
    tagline: 'Jira Cloud via API, com histórico de status',
    steps: [
      'Crie um token de API em id.atlassian.com → Segurança → Tokens de API.',
      'Copie o arquivo .env.example para .env e preencha a parte do Jira.',
      'Monte a JQL com os projetos que quer acompanhar.',
    ],
    env: [
      { name: 'JIRA_BASE_URL', hint: 'https://sua-empresa.atlassian.net' },
      { name: 'JIRA_EMAIL', hint: 'e-mail da sua conta' },
      { name: 'JIRA_API_TOKEN', hint: 'o token criado no passo 1' },
      { name: 'JIRA_JQL', hint: 'project in (GIR, ORQ) AND updated >= -365d' },
      { name: 'JIRA_EPIC_FIELD', hint: 'só no Jira com “Epic Link” clássico', optional: true },
    ],
    mapping: ['Projeto → time (prefixo da chave)', 'Tipo, status e prioridade do próprio Jira', 'Pai e épico → origem do bug', 'Componentes → mapa de calor'],
  },
  {
    id: 'trello',
    name: 'Trello',
    tagline: 'Um quadro por time, cartões viram itens',
    steps: [
      'Pegue sua chave de API em trello.com/power-ups/admin e gere um token de leitura.',
      'Abra cada quadro: o id está na URL (trello.com/b/ID/nome).',
      'Copie o .env.example para .env e preencha a parte do Trello.',
    ],
    env: [
      { name: 'TRELLO_KEY', hint: 'chave de API' },
      { name: 'TRELLO_TOKEN', hint: 'token de leitura' },
      { name: 'TRELLO_BOARDS', hint: 'idDoQuadro:GIR,outroId:ORQ' },
      { name: 'TRELLO_DONE_LISTS', hint: 'colunas que contam como concluído', optional: true },
    ],
    mapping: ['Quadro → time', 'Coluna → status', 'Etiquetas “bug” / “bug interno” → tipo; “alta”, “crítica”… → prioridade', '“comp:Nome” → componente · “épico:Nome” → épico'],
  },
  {
    id: 'azure',
    name: 'Azure DevOps',
    tagline: 'Azure Boards via API, com bugs, histórias e tarefas',
    steps: [
      'Crie um token de acesso pessoal (PAT) com leitura em Work Items.',
      'Copie o .env.example para .env e preencha a parte do Azure.',
      'Opcional: ligue caminhos de área a prefixos de time em AZURE_TEAMS.',
    ],
    env: [
      { name: 'AZURE_ORG', hint: 'dev.azure.com/ORGANIZAÇÃO' },
      { name: 'AZURE_PROJECT', hint: 'nome do projeto' },
      { name: 'AZURE_PAT', hint: 'token de acesso pessoal' },
      { name: 'AZURE_TEAMS', hint: 'Projeto\\Time:GIR,Projeto\\Outro:ORQ', optional: true },
      { name: 'AZURE_HISTORY', hint: 'true para calcular tempo em teste (mais lento)', optional: true },
    ],
    mapping: ['Caminho de área → time e componente', 'Severidade (bugs) ou prioridade → gravidade', 'Pai do tipo Épico/Feature → épico; outro pai → origem', 'Tags → etiquetas'],
  },
]

function Logo({ id }: { id: SourceId }) {
  const letters = { jira: 'J', trello: 'T', azure: 'A' }
  return <span className={`int-logo int-${id}`} aria-hidden>{letters[id]}</span>
}

function HowTo({ it, onClose, onImport }: { it: Integration; onClose: () => void; onImport: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [copied, setCopied] = useState(false)
  useEffect(() => { ref.current?.showModal() }, [])
  const cmd = `npm run sync:${it.id}`
  return (
    <dialog ref={ref} className="modal" onClose={onClose} onClick={e => e.target === ref.current && ref.current?.close()}>
      <header>
        <h2><Logo id={it.id} /> Conectar {it.name}</h2>
        <button className="ghost" onClick={() => ref.current?.close()} aria-label="Fechar">✕</button>
      </header>
      <p className="muted small">A conexão roda na sua máquina por um comando, porque as credenciais não podem ficar no navegador. O resultado é um arquivo que você importa aqui.</p>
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
      <footer>
        <span className="grow" />
        <button className="ghost" onClick={() => ref.current?.close()}>Fechar</button>
        <button className="pill" onClick={() => { ref.current?.close(); onImport() }}>Importar arquivo</button>
      </footer>
    </dialog>
  )
}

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
      {open && <HowTo it={open} onClose={() => setOpen(null)} onImport={onImport} />}
    </Card>
  )
}
