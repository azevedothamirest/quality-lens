import { useMemo, useState } from 'react'
import { CartesianGrid, Legend, Line, LineChart, XAxis, YAxis } from 'recharts'
import { chartColors, IssueTable, Logo, PageHeader, ScoreBadge } from '../../components'
import { generateInsights } from '../../core/insights'
import { computeMetrics, fmtPct, orgScore, scoreBand, withinGoal, type Metrics } from '../../core/metrics'
import { currentMonth, monthOf, parsePeriod, periodIdFor, type Period, type PeriodKind } from '../../core/period'
import { useStore } from '../../state'
import { goalsFor } from '../../core/classify'
import { usePaged } from '../../hooks/usePaged'

type Kind = PeriodKind

const COMPARE: Record<Kind, number> = { month: 3, quarter: 2, half: 2, year: 0 }

export function Report() {
  const { issues, allSquads, settings, period: current } = useStore()
  const latest = useMemo(() => issues.map(monthOf).sort().at(-1) ?? currentMonth(), [issues])
  const [generatedAt] = useState(() => new Date().toLocaleString('pt-BR'))
  const [kind, setKind] = useState<Kind>('month')
  const [ref, setRef] = useState(current.months.length === 1 ? current.months[0] : latest)
  const [sel, setSel] = useState<string[]>([])
  const squads = sel.length ? sel : allSquads
  const g = goalsFor(settings, squads.length === 1 ? squads[0] : undefined)
  const name = (s: string) => settings.squads[s] ?? s

  const period: Period = parsePeriod(periodIdFor(kind, ref))
  const scoped = useMemo(() => issues.filter(i => squads.includes(i.squad)), [issues, squads])
  const m = computeMetrics(scoped, period.months)
  const history = [...period.previous(COMPARE[kind]), period].map(p => ({ p, m: computeMetrics(scoped, p.months) }))
  const per = squads.map(s => ({ s, m: computeMetrics(scoped.filter(i => i.squad === s), period.months) }))
  const org = orgScore(per.map(x => ({ metrics: x.m })))
  const insights = generateInsights(issues, squads, period.months, settings, { includeNow: false })
  const inPeriod = scoped.filter(i => period.months.includes(monthOf(i)) && i.stage !== 'cancelled')
  const delivered = inPeriod.filter(i => i.kind === 'delivery' && i.stage === 'done')
  const bugParents = new Set(inPeriod.filter(i => i.kind !== 'delivery').map(i => i.parentKey))
  const listedDeliveries = delivered.length > 25 ? delivered.filter(d => bugParents.has(d.key)) : delivered

  const insPage = usePaged(insights)
  const histPage = usePaged(history)
  const perPage = usePaged(per)
  const goalCls = (ok: boolean | null) => (ok === null ? '' : ok ? 'up' : 'down')
  const MetricRow = ({ label, mm, gg = g }: { label: string; mm: Metrics; gg?: typeof g }) => (
    <tr>
      <td><strong>{label}</strong></td><td>{mm.delivered}</td>
      <td>{mm.internalBugs}</td><td className={goalCls(withinGoal.rejection(mm, gg))}>{fmtPct(mm.rejection)}</td>
      <td>{mm.externalBugs}</td><td className={goalCls(withinGoal.external(mm, gg))}>{fmtPct(mm.externalRate)}</td>
      <td className={goalCls(withinGoal.firstPass(mm, gg))}>{fmtPct(mm.firstPass)}</td><td><ScoreBadge score={mm.score} /></td>
    </tr>
  )

  return (
    <>
      <div className="report-controls no-print">
        <PageHeader title="Relatório do período" description="Um resumo pronto para imprimir ou salvar em PDF." />
        <div className="toolbar">
          <select aria-label="Tipo de período" value={kind} onChange={e => setKind(e.target.value as Kind)}>
            <option value="month">Mensal</option><option value="quarter">Trimestral</option><option value="half">Semestral</option><option value="year">Anual</option>
          </select>
          <input type="month" value={ref.slice(0, 7)} onChange={e => e.target.value && setRef(e.target.value)} aria-label="Mês de referência" />
          <div className="squad-pick">
            {allSquads.map(s => (
              <label key={s} className="check"><input type="checkbox" checked={sel.includes(s)} onChange={e => setSel(e.target.checked ? [...sel, s] : sel.filter(x => x !== s))} /> {name(s)}</label>
            ))}
          </div>
          <button className="pill" onClick={() => print()}>Gerar PDF</button>
        </div>
        <p className="muted small">“Gerar PDF” abre a impressão do navegador: escolha “Salvar como PDF”. Sem times marcados = todos.</p>
      </div>

      <article className="report">
        <section className="report-cover print-only" aria-hidden>
          <Logo size={96} />
          <span className="report-cover-brand">Quality Lens</span>
          <h1>Relatório de qualidade</h1>
          <p className="report-cover-period">{period.label}</p>
          <p>{squads.length === allSquads.length ? 'Todos os times' : squads.map(name).join(' · ')}</p>
          <footer>Gerado em {generatedAt}</footer>
        </section>
        <header className="report-head">
          <div>
            <span className="mono muted">Relatório de qualidade · {squads.length === allSquads.length ? 'todos os times' : squads.map(name).join(', ')}</span>
            <h1>{period.label}</h1>
          </div>
          <div className="brand mono"><Logo size={28} /> Quality Lens</div>
        </header>

        <section className="report-kpis">
          <div><span className="mono muted">Entregas</span><strong>{m.delivered}</strong></div>
          <div><span className="mono muted">Bugs internos</span><strong>{m.internalBugs}</strong><small className={goalCls(withinGoal.rejection(m, g))}>{fmtPct(m.rejection)} · meta {g.rejection}%</small></div>
          <div><span className="mono muted">Bugs externos</span><strong>{m.externalBugs}</strong><small className={goalCls(withinGoal.external(m, g))}>{fmtPct(m.externalRate)} · meta {g.external}%</small></div>
          <div><span className="mono muted">Nota</span><strong>{squads.length > 1 ? org.weighted ?? 'n/d' : m.score ?? 'n/d'}</strong><small>{scoreBand(squads.length > 1 ? org.weighted : m.score).label}</small></div>
        </section>

        <h2 className="mono">Fluxo</h2>
        <p>A fazer {m.inBacklog} · Em desenvolvimento {m.inDev} · Em teste {m.inTest} · Concluído {m.delivered} — 1º ciclo de QA {fmtPct(m.firstPass)} · Taxa de conclusão {fmtPct(m.completion)} · Eficiência do fluxo {fmtPct(m.flowEfficiency)}</p>

        <h2 className="mono">Pontos de atenção</h2>
        {insights.length ? (
          <ul className="report-insights">
            {insPage.items.map(i => (
              <li key={i.rule + i.title} className={`tone-${i.tone}`}>
                <strong>{i.title}</strong> — {i.rows.map(r => `${r.squad}: ${r.value}${r.note ? ` (${r.note})` : ''}`).join('; ')}
                {i.action && <em> {i.action}</em>}
              </li>
            ))}
          </ul>
        ) : null}
        {insPage.pager}
        {insights.length ? null : <p className="muted">Nenhum ponto de atenção no período.</p>}

        {history.length > 1 && (
          <>
            <h2 className="mono">Evolução</h2>
            <LineChart width={680} height={200} data={history.map(h => ({ name: h.p.label, Nota: h.m.score, '% Rejeição': h.m.rejection && +h.m.rejection.toFixed(1), '% Externos': h.m.externalRate && +h.m.externalRate.toFixed(1) }))}>
              <CartesianGrid stroke="#ddd" vertical={false} />
              <XAxis dataKey="name" fontSize={11} /><YAxis fontSize={11} />
              <Legend />
              <Line dataKey="Nota" stroke="#7c5ce0" strokeWidth={2} isAnimationActive={false} />
              <Line dataKey="% Rejeição" stroke={chartColors.warn} strokeWidth={2} isAnimationActive={false} />
              <Line dataKey="% Externos" stroke="#12a548" strokeWidth={2} isAnimationActive={false} />
            </LineChart>
            <table>
              <thead className="mono"><tr><th>Período</th><th>Entregas</th><th>Bugs int.</th><th>Rejeição</th><th>Bugs ext.</th><th>Taxa ext.</th><th>1º ciclo</th><th>Nota</th></tr></thead>
              <tbody>{histPage.items.map(h => <MetricRow key={h.p.id} label={h.p.label} mm={h.m} />)}</tbody>
            </table>
            {histPage.pager}
          </>
        )}

        {squads.length > 1 && (
          <>
            <h2 className="mono page-break">Comparativo entre times</h2>
            <table>
              <thead className="mono"><tr><th>Time</th><th>Entregas</th><th>Bugs int.</th><th>Rejeição</th><th>Bugs ext.</th><th>Taxa ext.</th><th>1º ciclo</th><th>Nota</th></tr></thead>
              <tbody>{perPage.items.map(x => <MetricRow key={x.s} label={name(x.s)} mm={x.m} gg={goalsFor(settings, x.s)} />)}</tbody>
            </table>
            {perPage.pager}
          </>
        )}

        <h2 className="mono page-break">Entregas concluídas{delivered.length > 25 && ` · ${listedDeliveries.length} com bugs, de ${delivered.length}`}</h2>
        <IssueTable issues={listedDeliveries} empty="Nenhuma entrega concluída." />
        <h2 className="mono">Bugs do período</h2>
        <IssueTable issues={inPeriod.filter(i => i.kind !== 'delivery')} showKind empty="Nenhum bug no período." />
        <footer className="mono muted small">Gerado em {generatedAt} · Quality Lens</footer>
      </article>
    </>
  )
}
