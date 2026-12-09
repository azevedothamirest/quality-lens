import { useRef, useState } from 'react'
import { Card } from '../components/ui'
import { defaultSettings } from '../core/classify'
import { parseCsv } from '../core/csv'
import { demoIssues } from '../core/demo'
import type { Goals, RawIssue, Rules, Settings as S } from '../core/types'
import { useStore } from '../store'
import { usePaged } from '../components/pager'

const SOURCE = { demo: 'dados de demonstração', csv: 'CSV importado', jira: 'sincronização com o Jira' }

function ListField({ label, value, onChange }: { label: string; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <label className="field">
      <span className="mono">{label}</span>
      <textarea rows={2} value={value.join(', ')} onChange={e => onChange(e.target.value.split(',').map(s => s.trim().toLowerCase()).filter(Boolean))} />
    </label>
  )
}

export default function Settings() {
  const { settings, setSettings, data, replaceData, allSquads, issues } = useStore()
  const [draft, setDraft] = useState<S>(settings)
  const [msg, setMsg] = useState<{ tone: 'ok' | 'crit'; text: string } | null>(null)
  const file = useRef<HTMLInputElement>(null)

  const setGoal = (k: keyof Goals, v: number) => setDraft({ ...draft, goals: { ...draft.goals, [k]: v } })
  const setRule = <K extends keyof Rules>(k: K, v: Rules[K]) => setDraft({ ...draft, rules: { ...draft.rules, [k]: v } })
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings)
  const prefixes = [...new Set([...allSquads, ...Object.keys(draft.squads)])].sort()

  const squadPage = usePaged(prefixes)

  async function onFile(f: File) {
    const text = await f.text()
    if (f.name.endsWith('.json')) {
      try {
        const raw = JSON.parse(text) as RawIssue[]
        if (!Array.isArray(raw) || !raw.every(r => r.key && r.created)) throw new Error()
        replaceData(raw, 'jira')
        setMsg({ tone: 'ok', text: `${raw.length} itens importados do JSON.` })
      } catch {
        setMsg({ tone: 'crit', text: 'JSON inválido: esperado o arquivo gerado por npm run sync.' })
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
            <button className="ghost" onClick={() => { replaceData(demoIssues(), 'demo'); setMsg({ tone: 'ok', text: 'Dados de demonstração restaurados.' }) }}>Usar dados demo</button>
            <input ref={file} type="file" accept=".csv,.json" hidden onChange={e => e.target.files?.[0] && onFile(e.target.files[0])} />
          </div>
          {msg && <p className={msg.tone === 'ok' ? 'up' : 'down'}>{msg.text}</p>}
          <details>
            <summary className="mono">Como exportar do Jira</summary>
            <ol className="small">
              <li><strong>CSV:</strong> no Jira, busque as issues (JQL), clique em <em>Exportar → CSV (todos os campos)</em> e importe aqui.</li>
              <li><strong>API:</strong> rode <code>npm run sync</code> com o <code>.env</code> configurado; ele gera <code>jira-export.json</code> para importar aqui.</li>
            </ol>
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

        <Card title="Squads · prefixo da chave → nome" span={6}>
          <div className="form-grid">
            {squadPage.items.map(p => (
              <label className="field" key={p}>
                <span className="mono">{p}{!allSquads.includes(p) && ' · sem dados'}</span>
                <input value={draft.squads[p] ?? ''} placeholder={p} onChange={e => setDraft({ ...draft, squads: { ...draft.squads, [p]: e.target.value } })} />
              </label>
            ))}
          </div>
          {squadPage.pager}
        </Card>

        <Card title="Como ler o seu Jira" span={6}>
          <p className="muted small">Separe por vírgula. Status que não aparecem em nenhuma lista contam como “em desenvolvimento”.</p>
          <ListField label="Tipos de entrega" value={draft.rules.deliveryTypes} onChange={v => setRule('deliveryTypes', v)} />
          <ListField label="Tipos de bug externo (produção)" value={draft.rules.externalBugTypes} onChange={v => setRule('externalBugTypes', v)} />
          <ListField label="Tipos de bug interno (achado no QA)" value={draft.rules.internalBugTypes} onChange={v => setRule('internalBugTypes', v)} />
          <ListField label="Labels de bug interno" value={draft.rules.internalBugLabels} onChange={v => setRule('internalBugLabels', v)} />
          {(['backlog', 'test', 'done', 'cancelled'] as const).map(st => (
            <ListField key={st} label={`Status · ${{ backlog: 'backlog', test: 'em teste', done: 'concluído', cancelled: 'cancelado' }[st]}`} value={draft.rules.stages[st]}
              onChange={v => setRule('stages', { ...draft.rules.stages, [st]: v })} />
          ))}
        </Card>
      </div>
      <div className="savebar">
        <button className="ghost" onClick={() => setDraft(defaultSettings)}>Restaurar padrões</button>
        <button className="ghost" disabled={!dirty} onClick={() => setDraft(settings)}>Descartar</button>
        <button className="pill" disabled={!dirty} onClick={() => setSettings(draft)}>Salvar configuração</button>
      </div>
    </>
  )
}
