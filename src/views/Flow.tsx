import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, chartColors, Kpi, tooltipStyle } from '../components/ui'
import { computeMetrics, fmtPct, withinGoal } from '../core/metrics'
import { daysBetween } from '../core/period'
import { useScoped, useStore } from '../store'
import { goalsFor } from '../core/classify'
import { usePaged } from '../components/pager'
import { TestTimeCard } from '../components/timing'

export default function Flow() {
  const { period, settings, squads, go } = useStore()
  const scoped = useScoped()
  const g = goalsFor(settings, squads.length === 1 ? squads[0] : undefined)
  const m = useMemo(() => computeMetrics(scoped, period.months), [scoped, period])
  const per = useMemo(() => squads.map(s => {
    const x = computeMetrics(scoped.filter(i => i.squad === s), period.months)
    return { name: settings.squads[s] ?? s, 'A fazer': x.inBacklog, 'Em desenvolvimento': x.inDev, 'Em teste': x.inTest, Concluído: x.delivered, x }
  }), [squads, scoped, period, settings])

  const stuck = useMemo(() => scoped
    .filter(i => i.kind === 'delivery' && i.stage === 'test' && i.testSince)
    .map(i => ({ i, days: Math.round(daysBetween(i.testSince!, new Date().toISOString())) }))
    .sort((a, b) => b.days - a.days), [scoped])

  const queue = usePaged(stuck)
  const stages = [
    { label: 'A fazer', n: m.inBacklog, c: 'var(--muted)' },
    { label: 'Em desenvolvimento', n: m.inDev, c: chartColors.lilac },
    { label: 'Em teste', n: m.inTest, c: chartColors.warn },
    { label: 'Concluído', n: m.delivered, c: chartColors.green },
  ]
  const total = stages.reduce((a, s) => a + s.n, 0) || 1

  return (
    <>
      <section className="hero compact">
        <span className="mono muted">Fluxo de entrega · {period.label}</span>
        <h1>Da ideia à <span className="mark">entrega</span></h1>
      </section>
      <div className="grid">
        <Kpi label="Taxa de conclusão" value={fmtPct(m.completion)} sub="(concluídas + ½ em teste) ÷ iniciadas" />
        <Kpi label="Eficiência do fluxo" value={fmtPct(m.flowEfficiency)} sub="concluídas ÷ iniciadas" />
        <Kpi label={`1º ciclo de QA · meta ${g.firstPass}%`} value={fmtPct(m.firstPass)} tone={withinGoal.firstPass(m, g) === null ? 'na' : withinGoal.firstPass(m, g) ? 'ok' : 'crit'} sub="concluídas sem nenhum bug interno" />
        <Kpi label="Retrabalho" value={fmtPct(m.rejection)} sub={`${m.internalBugs} bugs internos ÷ ${m.delivered} entregas`} />

        <Card title="Etapas" span={12}>
          <div className="pipeline">
            {stages.map(s => (
              <div key={s.label} style={{ flexGrow: Math.max(s.n, 0.5) }}>
                <div className="pipe-bar" style={{ background: s.c }} />
                <strong>{s.n}</strong> <span className="muted">{s.label} · {Math.round((s.n / total) * 100)}%</span>
              </div>
            ))}
          </div>
        </Card>

        <TestTimeCard issues={scoped} months={period.months} />

        <Card title="Etapas por time" span={7}>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={per} margin={{ left: -16 }}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="name" stroke="var(--muted)" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis stroke="var(--muted)" tickLine={false} axisLine={false} fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--border)' }} />
              <Legend />
              <Bar dataKey="A fazer" stackId="a" fill="#6b6b6b" />
              <Bar dataKey="Em desenvolvimento" stackId="a" fill={chartColors.lilac} />
              <Bar dataKey="Em teste" stackId="a" fill={chartColors.warn} />
              <Bar dataKey="Concluído" stackId="a" fill={chartColors.green} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title={`Fila de teste agora · alerta após ${g.agingDays} dias`} span={5}>
          {stuck.length ? (
            <ul className="queue">
              {queue.items.map(({ i, days }) => (
                <li key={i.key}>
                  <span className="mono-cell">{i.key}</span>
                  <span className="grow">{i.title}</span>
                  <span className={days > g.agingDays ? 'badge bg-crit' : 'badge bg-na'}>{days}d</span>
                </li>
              ))}
            </ul>
          ) : null}
          {queue.pager}
          {stuck.length ? null : <p className="muted">Fila de teste vazia (ou os dados não trazem a data de entrada em teste).</p>}
          {stuck.length > 0 && <button className="link mono" onClick={() => go('deliveries', { keys: stuck.map(s => s.i.key) })}>Ver todas ↗</button>}
        </Card>
      </div>
    </>
  )
}
