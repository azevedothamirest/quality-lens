import { useMemo } from 'react'
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, chartColors, InsightCard, Kpi, ScoreBadge, tooltipStyle } from '../components/ui'
import { generateInsights } from '../core/insights'
import { computeMetrics, fmtPct, orgScore, scoreBand, withinGoal } from '../core/metrics'
import { monthLabel } from '../core/period'
import { useScoped, useStore } from '../store'

function Delta({ now, before, invert, unit = 'p.p.' }: { now: number | null; before: number | null; invert?: boolean; unit?: string }) {
  if (now === null || before === null) return <span className="muted">sem base anterior</span>
  const d = now - before
  if (Math.abs(d) < 0.05) return <span className="muted">estável vs anterior</span>
  const good = invert ? d < 0 : d > 0
  return <span className={good ? 'up' : 'down'}>{d > 0 ? '▲' : '▼'} {unit ? Math.abs(d).toFixed(1) : Math.round(Math.abs(d))}{unit && ` ${unit}`} vs anterior</span>
}

export default function Overview() {
  const { period, settings, squads, issues, go } = useStore()
  const scoped = useScoped()
  const g = settings.goals

  const m = useMemo(() => computeMetrics(scoped, period.months), [scoped, period])
  const prev = useMemo(() => computeMetrics(scoped, period.previous(1)[0].months), [scoped, period])
  const org = useMemo(() => orgScore(squads.map(s => ({ metrics: computeMetrics(scoped.filter(i => i.squad === s), period.months) }))), [scoped, squads, period])
  const trend = useMemo(() => {
    const last = period.months[period.months.length - 1]
    const months = Array.from({ length: 12 }, (_, k) => {
      const [y, mm] = last.split('-').map(Number)
      const d = new Date(Date.UTC(y, mm - 1 - (11 - k), 1))
      return d.toISOString().slice(0, 7)
    })
    return months.map(mo => {
      const x = computeMetrics(scoped, [mo])
      return { month: monthLabel(mo), entregas: x.delivered, rejeicao: x.rejection === null ? null : +x.rejection.toFixed(1), externos: x.externalRate === null ? null : +x.externalRate.toFixed(1), score: x.score }
    })
  }, [scoped, period])
  const top = useMemo(() => generateInsights(issues, squads, period.months, settings).slice(0, 3), [issues, squads, period, settings])

  const tone = (ok: boolean | null) => (ok === null ? 'na' : ok ? 'ok' : 'crit')

  return (
    <>
      <section className="hero">
        <span className="mono muted">Visão geral · {period.label} · {squads.length} time{squads.length > 1 ? 's' : ''}</span>
        <h1>A qualidade do seu time, <span className="mark">em foco</span></h1>
      </section>
      <div className="grid">
        <Kpi label="Entregas concluídas" value={m.delivered} sub={<Delta now={m.delivered} before={prev.delivered} unit="" />} />
        <Kpi label={`Rejeição · meta ${g.rejection}%`} value={fmtPct(m.rejection)} tone={tone(withinGoal.rejection(m, g))}
          sub={<>{m.internalBugs} bugs internos · <Delta now={m.rejection} before={prev.rejection} invert /></>} />
        <Kpi label={`Bugs externos · meta ${g.external}%`} value={fmtPct(m.externalRate)} tone={tone(withinGoal.external(m, g))}
          sub={<>{m.externalBugs} em produção · {m.criticalExternal} críticos</>} />
        <Kpi label="Nota da organização" value={org.weighted ?? 'n/d'} tone={scoreBand(org.weighted).tone}
          sub={<>{scoreBand(org.weighted).label} · média simples {org.simple ?? 'n/d'}{org.divergent && <span className="down"> · ⚠ divergência</span>}</>} />

        <Card title="Últimos 12 meses" span={8}>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={trend} margin={{ left: -16, right: 0 }}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="month" stroke="var(--muted)" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis yAxisId="l" stroke="var(--muted)" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis yAxisId="r" orientation="right" stroke="var(--muted)" tickLine={false} axisLine={false} fontSize={12} unit="%" />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              <Bar yAxisId="l" dataKey="entregas" name="Entregas" fill={chartColors.lilac} fillOpacity={0.35} radius={[6, 6, 0, 0]} />
              <Line yAxisId="r" dataKey="rejeicao" name="% Rejeição" stroke={chartColors.lilac} strokeWidth={2} dot={false} connectNulls />
              <Line yAxisId="r" dataKey="externos" name="% Bugs externos" stroke={chartColors.green} strokeWidth={2} dot={false} connectNulls />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Fluxo no período" span={4}>
          <dl className="stats">
            <div><dt>1º ciclo de QA</dt><dd className={withinGoal.firstPass(m, g) === false ? 'down' : ''}>{fmtPct(m.firstPass)}</dd></div>
            <div><dt>Taxa de conclusão</dt><dd>{fmtPct(m.completion)}</dd></div>
            <div><dt>Eficiência do fluxo</dt><dd>{fmtPct(m.flowEfficiency)}</dd></div>
            <div><dt>Em teste agora</dt><dd>{m.inTest}</dd></div>
            <div><dt>Nota do período</dt><dd><ScoreBadge score={m.score} /></dd></div>
          </dl>
          {m.smallSample && <p className="muted small">⚠ Amostra pequena (menos de 5 entregas): leia com cautela.</p>}
        </Card>

        <Card title="Onde olhar primeiro" right={<button className="link mono" onClick={() => go('benchmark')}>Todos os alertas ↗</button>}>
          <div className="insights">
            {top.length ? top.map(i => <InsightCard key={i.rule + i.title} insight={i} />) : <p className="muted">Nada fora do esperado neste período.</p>}
          </div>
        </Card>
      </div>
    </>
  )
}
