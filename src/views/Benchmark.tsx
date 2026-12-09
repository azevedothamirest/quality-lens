import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, chartColors, InsightCard, ScoreBadge, Segmented, tooltipStyle } from '../components/ui'
import { generateInsights, type Tone } from '../core/insights'
import { computeMetrics, fmtPct, orgScore, withinGoal } from '../core/metrics'
import { useScoped, useStore } from '../store'
import { goalsFor } from '../core/classify'
import { usePaged } from '../components/pager'

export default function Benchmark() {
  const { period, settings, squads, issues } = useStore()
  const scoped = useScoped()
  const [tone, setTone] = useState<'all' | Tone>('all')
  const g = settings.goals

  const rows = useMemo(() => squads.map(s => ({ s, name: settings.squads[s] ?? s, m: computeMetrics(scoped.filter(i => i.squad === s), period.months) })), [squads, scoped, period, settings])
  const ranked = rows.filter(r => r.m.score !== null).sort((a, b) => b.m.score! - a.m.score! || b.m.delivered - a.m.delivered)
  const unranked = rows.filter(r => r.m.score === null)
  const org = orgScore(rows.map(r => ({ metrics: r.m })))
  const insights = useMemo(() => generateInsights(issues, squads, period.months, settings), [issues, squads, period, settings])
  const shown = tone === 'all' ? insights : insights.filter(i => i.tone === tone)
  const rankPage = usePaged(ranked)
  const insPage = usePaged(shown)
  const count = (t: Tone) => insights.filter(i => i.tone === t).length

  const cls = (ok: boolean | null) => (ok === null ? 'muted' : ok ? 'up' : 'down')

  return (
    <>
      <section className="hero compact">
        <span className="mono muted">Comparativo e alertas · {period.label}</span>
        <h1>Quem está <span className="mark">voando</span> e onde dói</h1>
      </section>
      <div className="grid">
        <Card title="Classificação por nota" span={8} right={<span className="mono muted small">org. ponderada {org.weighted ?? 'n/d'} · simples {org.simple ?? 'n/d'}</span>}>
          <div className="table-wrap">
            <table>
              <thead className="mono"><tr><th>#</th><th>Time</th><th>Entregas</th><th>Bugs int.</th><th>Rejeição</th><th>Bugs ext.</th><th>Taxa ext.</th><th>1º ciclo</th><th>Nota</th></tr></thead>
              <tbody>
                {rankPage.items.map(r => (
                  <tr key={r.s}>
                    <td className="muted">{ranked.indexOf(r) + 1}</td>
                    <td><strong>{r.name}</strong>{r.m.smallSample && <span className="chip mono warn-chip" title="Menos de 5 entregas">amostra</span>}</td>
                    <td>{r.m.delivered}</td>
                    <td>{r.m.internalBugs}</td>
                    <td className={cls(withinGoal.rejection(r.m, goalsFor(settings, r.s)))}>{fmtPct(r.m.rejection)}</td>
                    <td>{r.m.externalBugs}</td>
                    <td className={cls(withinGoal.external(r.m, goalsFor(settings, r.s)))}>{fmtPct(r.m.externalRate)}</td>
                    <td className={cls(withinGoal.firstPass(r.m, goalsFor(settings, r.s)))}>{fmtPct(r.m.firstPass)}</td>
                    <td><ScoreBadge score={r.m.score} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rankPage.pager}
          {unranked.length > 0 && (
            <p className="muted small">Sem entregas no período (fora da classificação): {unranked.map(r => `${r.name} · ${r.m.internalBugs} int. / ${r.m.externalBugs} ext.`).join(' · ')}</p>
          )}
        </Card>
        <Card title="Nota por time" span={4}>
          <ResponsiveContainer width="100%" height={Math.max(160, ranked.length * 48)}>
            <BarChart data={ranked.map(r => ({ name: r.name, score: r.m.score }))} layout="vertical" margin={{ left: 10, right: 16 }}>
              <CartesianGrid stroke="var(--border)" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} stroke="var(--muted)" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis type="category" dataKey="name" stroke="var(--muted)" tickLine={false} axisLine={false} width={90} fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--border)' }} />
              <Bar dataKey="score" radius={[0, 8, 8, 0]}>
                {ranked.map(r => <Cell key={r.s} fill={r.m.score! >= 85 ? chartColors.green : r.m.score! >= 70 ? chartColors.warn : chartColors.danger} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title={`Alertas automáticos · metas: rejeição ≤ ${g.rejection}% · externos ≤ ${g.external}% · parado em teste ${g.agingDays}d`}
          right={<Segmented value={tone} onChange={setTone} options={[
            { id: 'all', label: `Todos ${insights.length}` },
            { id: 'crit', label: `Críticos ${count('crit')}` },
            { id: 'warn', label: `Atenção ${count('warn')}` },
            { id: 'ok', label: `Positivos ${count('ok')}` },
          ]} />}>
          <div className="insights">
            {shown.length ? insPage.items.map(i => <InsightCard key={i.rule + i.title} insight={i} />) : <p className="muted">Nenhum alerta nesta categoria.</p>}
          </div>
          {insPage.pager}
        </Card>
      </div>
    </>
  )
}
