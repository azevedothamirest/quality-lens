import { useEffect, useRef, useState } from 'react'
import { Card } from '../components/ui'
import { defaultSettings } from '../core/classify'
import { parseCsv } from '../core/csv'
import { demoIssues } from '../core/demo'
import type { Goals, Milestone, RawIssue, Rules, Settings as S } from '../core/types'
import { monthLabel } from '../core/period'
import { useStore } from '../store'
import { usePaged } from '../components/pager'
import { IntegrationsCard } from '../components/integrations'

const SOURCE = { demo: 'dados de demonstração', csv: 'CSV importado', jira: 'Jira', trello: 'Trello', azure: 'Azure DevOps' }

function ListField({ label, value, onChange }: { label: string; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <label className="field">
      <span className="mono">{label}</span>
      <textarea rows={3} value={value.join(', ')} onChange={e => onChange(e.target.value.split(',').map(s => s.trim().toLowerCase()).filter(Boolean))} />
    </label>
  )
}

const STAGE_LABEL = { backlog: 'a fazer', test: 'em teste', done: 'concluído', cancelled: 'cancelado' } as const

const SUMMARY: [string, (r: Rules) => string[]][] = [
  ['Entregas', r => r.deliveryTypes],
  ['Bugs externos', r => r.externalBugTypes],
  ['Bugs internos', r => [...r.internalBugTypes, ...r.internalBugLabels]],
  ['Status de teste', r => r.stages.test],
  ['Status concluído', r => r.stages.done],
  ['Status cancelado', r => r.stages.cancelled],
]

/** Popup com as regras de leitura do Jira. Edita uma cópia; só grava ao salvar. */
function RulesModal({ rules, onSave, onClose }: { rules: Rules; onSave: (r: Rules) => void; onClose: () => void }) {
  const [r, setR] = useState(rules)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  const set = <K extends keyof Rules>(k: K, v: Rules[K]) => setR({ ...r, [k]: v })
  return (
    <dialog ref={ref} className="modal" onClose={onClose} onClick={e => e.target === ref.current && ref.current?.close()}>
      <header>
        <h2>Como ler o seu Jira</h2>
        <button className="ghost" onClick={() => ref.current?.close()} aria-label="Fechar">✕</button>
      </header>
      <p className="muted small">Separe por vírgula; maiúsculas não importam. Status que não aparecem em nenhuma lista contam como “em desenvolvimento”.</p>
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
      <footer>
        <button className="ghost" onClick={() => setR(defaultSettings.rules)}>Restaurar padrões</button>
        <span className="grow" />
        <button className="ghost" onClick={() => ref.current?.close()}>Cancelar</button>
        <button className="pill" onClick={() => onSave(r)}>Salvar regras</button>
      </footer>
    </dialog>
  )
}

const GOAL_FIELDS: [keyof Goals, string][] = [['rejection', '% Rejeição máx.'], ['external', '% Bugs externos máx.'], ['firstPass', '1º ciclo de QA mín. %'], ['agingDays', 'Alerta de fila em teste (dias)']]

/** Metas de um time. Campo vazio = usa a meta geral. */
function TeamGoalsModal({ name, base, value, onSave, onClose }: { name: string; base: Goals; value: Partial<Goals>; onSave: (v: Partial<Goals>) => void; onClose: () => void }) {
  const [v, setV] = useState<Partial<Goals>>(value)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} className="modal modal-sm" onClose={onClose} onClick={e => e.target === ref.current && ref.current?.close()}>
      <header>
        <h2>Metas do time {name}</h2>
        <button className="ghost" onClick={() => ref.current?.close()} aria-label="Fechar">✕</button>
      </header>
      <p className="muted small">Deixe em branco para usar a meta geral. Útil para um time novo, que ainda está ganhando ritmo.</p>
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
      <footer>
        <button className="ghost" onClick={() => setV({})}>Usar metas gerais</button>
        <span className="grow" />
        <button className="ghost" onClick={() => ref.current?.close()}>Cancelar</button>
        <button className="pill" onClick={() => onSave(v)}>Salvar metas</button>
      </footer>
    </dialog>
  )
}

/** Eventos anotados na linha do tempo, para explicar picos nos gráficos. */
function MilestonesCard({ milestones, onChange }: { milestones: Milestone[]; onChange: (m: Milestone[]) => void }) {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7))
  const [label, setLabel] = useState('')
  const sorted = [...milestones].sort((a, b) => b.month.localeCompare(a.month))
  const page = usePaged(sorted)
  const add = () => {
    if (!label.trim() || !month) return
    onChange([...milestones, { id: crypto.randomUUID(), month, label: label.trim().slice(0, 60) }])
    setLabel('')
  }
  return (
    <Card title="Marcos na linha do tempo" span={12}>
      <p className="muted small">Anote eventos que explicam picos, como “release grande” ou “time trocou de QA”. Eles aparecem no gráfico da visão geral.</p>
      <form className="row" onSubmit={e => { e.preventDefault(); add() }}>
        <input type="month" value={month} onChange={e => setMonth(e.target.value)} aria-label="Mês do marco" />
        <input className="grow-input" value={label} maxLength={60} placeholder="O que aconteceu?" onChange={e => setLabel(e.target.value)} aria-label="Descrição do marco" />
        <button className="pill" type="submit" disabled={!label.trim()}>Adicionar</button>
      </form>
      {sorted.length > 0 && (
        <ul className="queue">
          {page.items.map(m => (
            <li key={m.id}>
              <span className="mono-cell">{monthLabel(m.month)}</span>
              <span className="grow">{m.label}</span>
              <button className="link mono" onClick={() => onChange(milestones.filter(x => x.id !== m.id))} aria-label={`Remover ${m.label}`}>remover</button>
            </li>
          ))}
        </ul>
      )}
      {page.pager}
    </Card>
  )
}

export default function Settings() {
  const { settings, setSettings, data, replaceData, allSquads, issues } = useStore()
  const [draft, setDraft] = useState<S>(settings)
  const [msg, setMsg] = useState<{ tone: 'ok' | 'crit'; text: string } | null>(null)
  const file = useRef<HTMLInputElement>(null)

  const setGoal = (k: keyof Goals, v: number) => setDraft({ ...draft, goals: { ...draft.goals, [k]: v } })
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings)
  const prefixes = [...new Set([...allSquads, ...Object.keys(draft.squads)])].sort()

  const squadPage = usePaged(prefixes)
  const [rulesOpen, setRulesOpen] = useState(false)
  const [goalsFor, setGoalsFor] = useState<string | null>(null)
  const saveNow = (next: S) => { setSettings(next); setDraft(d => ({ ...d, teamGoals: next.teamGoals, milestones: next.milestones })) }

  async function onFile(f: File) {
    const text = await f.text()
    if (f.name.endsWith('.json')) {
      try {
        const parsed = JSON.parse(text) as RawIssue[] | { source?: string; issues: RawIssue[] }
        const raw = Array.isArray(parsed) ? parsed : parsed.issues
        const source = (!Array.isArray(parsed) && ['jira', 'trello', 'azure'].includes(parsed.source ?? '') ? parsed.source : 'jira') as 'jira' | 'trello' | 'azure'
        if (!Array.isArray(raw) || !raw.every(r => r.key && r.created)) throw new Error()
        replaceData(raw, source)
        setMsg({ tone: 'ok', text: `${raw.length} itens importados de ${SOURCE[source]}.` })
      } catch {
        setMsg({ tone: 'crit', text: 'Arquivo inválido: use o quality-lens-export.json gerado pelo npm run sync.' })
      }
      return
    }
    const r = parseCsv(text)
    if (r.missing.length) return setMsg({ tone: 'crit', text: `Colunas obrigatórias não encontradas: ${r.missing.join(', ')}.` })
    replaceData(r.issues, 'csv')
    setMsg({ tone: r.errors.length ? 'crit' : 'ok', text: `${r.issues.length} itens importados.${r.errors.length ? ` ${r.errors.length} linhas ignoradas (${r.errors.slice(0, 2).join('; ')}…)` : ''}` })
  }

  return (
    <>
      <section className="hero compact">
        <span className="mono muted">Configuração</span>
        <h1>Do <span className="mark">seu jeito</span></h1>
      </section>
      <div className="grid">
        <Card title="Dados" span={6}>
          <p>Fonte atual: <strong>{SOURCE[data.source]}</strong> · {data.raw.length} itens ({issues.length} reconhecidos) · {new Date(data.importedAt).toLocaleString('pt-BR')}</p>
          <p className="muted small">Tudo fica no seu navegador. Nada é enviado para servidor nenhum.</p>
          <div className="row">
            <button className="pill" onClick={() => file.current?.click()}>Importar CSV ou JSON</button>
            <button className="ghost" onClick={() => { replaceData(demoIssues(), 'demo'); setMsg({ tone: 'ok', text: 'Dados de demonstração restaurados.' }) }}>Usar dados de demonstração</button>
            <input ref={file} type="file" accept=".csv,.json" hidden onChange={e => e.target.files?.[0] && onFile(e.target.files[0])} />
          </div>
          {msg && <p className={msg.tone === 'ok' ? 'up' : 'down'}>{msg.text}</p>}
          <details>
            <summary className="mono">Importar CSV do Jira</summary>
            <p className="small">No Jira, busque os itens (JQL), clique em <em>Exportar → CSV (todos os campos)</em> e importe aqui. Para conexão direta, veja Integrações abaixo.</p>
          </details>
        </Card>

        <Card title="Metas" span={6}>
          <div className="form-grid">
            {([['rejection', '% Rejeição máx.'], ['external', '% Bugs externos máx.'], ['firstPass', '1º ciclo de QA mín. %'], ['agingDays', 'Alerta de fila em teste (dias)']] as [keyof Goals, string][]).map(([k, l]) => (
              <label className="field" key={k}>
                <span className="mono">{l}</span>
                <input type="number" min={0} max={k === 'agingDays' ? 90 : 100} value={draft.goals[k]} onChange={e => setGoal(k, Number(e.target.value))} />
              </label>
            ))}
          </div>
        </Card>

        <Card title="Times · prefixo da chave → nome" span={6}>
          <div className="form-grid">
            {squadPage.items.map(p => (
              <div className="field" key={p}>
                <span className="mono">{p}{!allSquads.includes(p) && ' · sem dados'}{settings.teamGoals[p] && Object.keys(settings.teamGoals[p]).length > 0 && ' · metas próprias'}</span>
                <div className="input-row">
                  <input value={draft.squads[p] ?? ''} placeholder={p} aria-label={`Nome do time ${p}`} onChange={e => setDraft({ ...draft, squads: { ...draft.squads, [p]: e.target.value } })} />
                  <button className="ghost small" onClick={() => setGoalsFor(p)}>Metas</button>
                </div>
              </div>
            ))}
          </div>
          {squadPage.pager}
        </Card>

        <Card title="Como ler o seu Jira" span={6} right={<button className="ghost small" onClick={() => setRulesOpen(true)}>Editar regras</button>}>
          <dl className="rules-summary">
            {SUMMARY.map(([label, get]) => {
              const v = get(settings.rules)
              return <div key={label}><dt className="muted">{label}</dt><dd title={v.join(', ')}>{v.length} {v.length === 1 ? 'nome' : 'nomes'}</dd></div>
            })}
          </dl>
        </Card>
        <IntegrationsCard current={data.source} importedAt={data.importedAt} onImport={() => file.current?.click()} />
        <MilestonesCard milestones={settings.milestones} onChange={milestones => saveNow({ ...settings, milestones })} />
      </div>
      <div className="savebar">
        <button className="ghost" onClick={() => setDraft(defaultSettings)}>Restaurar padrões</button>
        <button className="ghost" disabled={!dirty} onClick={() => setDraft(settings)}>Descartar</button>
        <button className="pill" disabled={!dirty} onClick={() => setSettings(draft)}>Salvar configuração</button>
      </div>
      {goalsFor && (
        <TeamGoalsModal
          name={settings.squads[goalsFor] ?? goalsFor}
          base={settings.goals}
          value={settings.teamGoals[goalsFor] ?? {}}
          onClose={() => setGoalsFor(null)}
          onSave={v => {
            const teamGoals = { ...settings.teamGoals }
            if (Object.keys(v).length) teamGoals[goalsFor] = v
            else delete teamGoals[goalsFor]
            saveNow({ ...settings, teamGoals })
            setGoalsFor(null)
          }}
        />
      )}
      {rulesOpen && (
        <RulesModal
          rules={settings.rules}
          onClose={() => setRulesOpen(false)}
          onSave={rules => {
            setSettings({ ...settings, rules })
            setDraft(d => ({ ...d, rules }))
            setRulesOpen(false)
          }}
        />
      )}
    </>
  )
}
