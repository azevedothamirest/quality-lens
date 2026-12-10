import { useRef, useState } from 'react'
import { Card, PageHeader, plural, SOURCE_LABEL } from '../../components'
import { defaultSettings } from '../../core/classify'
import { demoIssues } from '../../core/demo'
import { parseImport } from '../../core/importFile'
import type { Goals, Settings as S } from '../../core/types'
import { usePaged } from '../../hooks/usePaged'
import { useStore } from '../../state'
import { IntegrationsCard } from './integrations/IntegrationsCard'
import { MilestonesCard } from './MilestonesCard'
import { RulesModal } from './RulesModal'
import { SUMMARY } from './rulesSummary'
import { TeamGoalsModal } from './TeamGoalsModal'

type Tab = 'data' | 'goals' | 'rules' | 'milestones'

const TABS: { id: Tab; label: string }[] = [
  { id: 'data', label: 'Dados e integrações' },
  { id: 'goals', label: 'Metas e times' },
  { id: 'rules', label: 'Leitura dos dados' },
  { id: 'milestones', label: 'Marcos' },
]

export function Settings() {
  const [tab, setTab] = useState<Tab>('data')
  const { settings, setSettings, data, replaceData, eraseAll, allSquads, issues } = useStore()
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
    const r = parseImport(f.name, await f.text())
    if (!r.ok) return setMsg({ tone: 'crit', text: r.error })
    replaceData(r.raw, r.source)
    const skipped = r.warnings.length ? ` ${plural(r.warnings.length, 'linha ignorada', 'linhas ignoradas')} (${r.warnings.slice(0, 2).join('; ')}…)` : ''
    setMsg({ tone: skipped ? 'crit' : 'ok', text: `${plural(r.raw.length, 'item importado', 'itens importados')} de ${SOURCE_LABEL[r.source]}.${skipped}` })
  }

  return (
    <>
      <PageHeader title="Ajustes" description="De onde vêm os dados, metas, nomes dos times e como cada status é lido." />
      <div className="subnav no-print">
        <div className="subtabs" role="tablist" aria-label="Ajustes">
          {TABS.map(t => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>{t.label}</button>
          ))}
        </div>
      </div>
      <div className="grid">
        {tab === 'data' && (
          <>
        <Card title="Dados" span={6}>
          <p>Fonte atual: <strong>{SOURCE_LABEL[data.source]}</strong> · {plural(data.raw.length, 'item', 'itens')} ({plural(issues.length, 'reconhecido')}) · {new Date(data.importedAt).toLocaleString('pt-BR')}</p>
          <p className="muted small">Tudo fica no seu navegador. Nada é enviado para servidor nenhum.</p>
          <div className="row">
            <button className="pill" onClick={() => file.current?.click()}>Importar CSV ou JSON</button>
            <button className="ghost" onClick={() => { replaceData(demoIssues(), 'demo'); setMsg({ tone: 'ok', text: 'Dados de demonstração restaurados.' }) }}>Usar dados de demonstração</button>
            <input ref={file} type="file" accept=".csv,.json" hidden onChange={e => e.target.files?.[0] && onFile(e.target.files[0])} />
          </div>
          {msg && <p className={msg.tone === 'ok' ? 'up' : 'down'}>{msg.text}</p>}
          <div className="erase">
            <p className="small"><strong>Saindo da empresa ou trocando de computador?</strong> Apague tudo o que foi importado, os nomes dos times, as metas e os marcos deste navegador.</p>
            <button className="danger-btn" onClick={() => {
              if (!confirm('Apagar todos os dados, ajustes e marcos deste navegador? Isso não pode ser desfeito.')) return
              eraseAll()
              setMsg({ tone: 'ok', text: 'Tudo apagado. Você está vendo os dados de demonstração.' })
            }}>Apagar meus dados</button>
          </div>
          <details>
            <summary className="mono">Importar CSV do Jira</summary>
            <p className="small">No Jira, busque os itens (JQL), clique em <em>Exportar → CSV (todos os campos)</em> e importe aqui. Para conexão direta, veja Integrações ao lado.</p>
          </details>
        </Card>

        <IntegrationsCard current={data.source} importedAt={data.importedAt} onImport={() => file.current?.click()} />
          </>
        )}
        {tab === 'goals' && (
          <>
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

          </>
        )}
        {tab === 'rules' && (
        <Card title="Como ler o seu Jira" span={6} right={<button className="ghost small" onClick={() => setRulesOpen(true)}>Editar regras</button>}>
          <dl className="rules-summary">
            {SUMMARY.map(([label, get]) => {
              const v = get(settings.rules)
              return <div key={label}><dt className="muted">{label}</dt><dd title={v.join(', ')}>{plural(v.length, 'nome')}</dd></div>
            })}
          </dl>
        </Card>
        )}
        {tab === 'milestones' && (
        <MilestonesCard milestones={settings.milestones} onChange={milestones => saveNow({ ...settings, milestones })} />
        )}
      </div>
      {tab === 'goals' && <div className="savebar">
        <button className="ghost" onClick={() => setDraft(defaultSettings)}>Restaurar padrões</button>
        <button className="ghost" disabled={!dirty} onClick={() => setDraft(settings)}>Descartar</button>
        <button className="pill" disabled={!dirty} onClick={() => setSettings(draft)}>Salvar configuração</button>
      </div>}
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
