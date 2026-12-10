import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { axisProps, Card, chartColors, PageHeader, ScoreBadge, tooltipStyle } from '../../components'
import { goalsFor } from '../../core/classify'
import { computeMetrics, fmtPct, orgScore, withinGoal } from '../../core/metrics'
import { usePaged } from '../../hooks/usePaged'
import { useScoped, useStore } from '../../state'

/** Classificação dos times por nota, com as métricas de cada um contra a meta. */
export function Teams() {
  const { period, settings, squads } = useStore()
  const scoped = useScoped()
  const rows = useMemo(() => squads.map(s => ({ s, name: settings.squads[s] ?? s, m: computeMetrics(scoped.filter(i => i.squad === s), period.months) })), [squads, scoped, period, settings])
  const ranked = rows.filter(r => r.m.score !== null).sort((a, b) => b.m.score! - a.m.score! || b.m.delivered - a.m.delivered)
  const unranked = rows.filter(r => r.m.score === null)
  const org = orgScore(rows.map(r => ({ metrics: r.m })))
  const rankPage = usePaged(ranked)
  const cls = (ok: boolean | null) => (ok === null ? 'muted' : ok ? 'up' : 'down')

  return (
    <>
      <PageHeader title="Times" description="Classificação pela nota de qualidade e cada métrica contra a meta." context={period.label} />
      <div className="grid">
        <Card title="Classificação por nota" span={8} right={<span className="mono muted small">org. ponderada {org.weighted ?? 'n/d'} · simples {org.simple ?? 'n/d'}</span>}>
          <div className="table-wrap" tabIndex={0} role="region" aria-label="Tabela (role para o lado se precisar)">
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
              <XAxis type="number" domain={[0, 100]} {...axisProps} />
              <YAxis type="category" dataKey="name" stroke="var(--muted)" tickLine={false} axisLine={false} width={90} fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--border)' }} />
              <Bar dataKey="score" radius={[0, 8, 8, 0]}>
                {ranked.map(r => <Cell key={r.s} fill={r.m.score! >= 85 ? chartColors.green : r.m.score! >= 70 ? chartColors.warn : chartColors.danger} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </>
  )
}
