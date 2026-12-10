import { useMemo } from 'react'
import { CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { axisProps, Card, chartColors, PageHeader, tooltipStyle } from '../../components'
import { goalsFor } from '../../core/classify'
import { monthLabel } from '../../core/period'
import { fmtNumber } from '../../core/text'
import { describeOutlook, trends, type Outlook, type TrendSeries } from '../../core/trend'
import { useScoped, useStore } from '../../state'

const TONE: Record<Outlook['kind'], 'up' | 'down' | 'muted'> = {
  reaches: 'up', holding: 'up', leaving: 'down', drifting: 'down', flat: 'muted', unknown: 'muted',
}

function fmt(v: number | null, unit: TrendSeries['unit']) {
  return v === null ? 'n/d' : `${fmtNumber(v, unit === '%' ? 1 : 0)}${unit}`
}

/** Variação por mês, já dizendo se é para o lado bom. */
function Pace({ s }: { s: TrendSeries }) {
  if (s.slope === null) return null
  const good = s.higherIsBetter ? s.slope > 0 : s.slope < 0
  const sign = s.slope > 0 ? '+' : s.slope < 0 ? '−' : ''
  const unit = s.unit === '%' ? ' p.p.' : ''
  return <span className={s.slope === 0 ? 'muted' : good ? 'up' : 'down'}>{sign}{fmtNumber(Math.abs(s.slope), 1)}{unit} por mês</span>
}

function TrendCard({ s }: { s: TrendSeries }) {
  const last = [...s.points].reverse().find(p => p.value !== null)?.value ?? null
  // Histórico em linha cheia; projeção tracejada começando no último mês com dado.
  const data = [
    ...s.points.map(p => ({ month: monthLabel(p.month), real: p.value, proj: null as number | null })),
    ...s.forecast.map(f => ({ month: monthLabel(f.month), real: null, proj: f.value })),
  ]
  const joint = s.points.length - 1
  if (s.forecast.length && data[joint].real !== null) data[joint].proj = data[joint].real
  return (
    <Card title={s.label} subtitle={`Meta: ${s.higherIsBetter ? 'pelo menos' : 'até'} ${fmt(s.goal, s.unit)}`} span={6}>
      <div className="trend-head">
        <strong className="kpi">{fmt(last, s.unit)}</strong>
        <Pace s={s} />
      </div>
      <p className={`trend-outlook ${TONE[s.outlook.kind]}`}>{describeOutlook(s)}</p>
      <ResponsiveContainer width="100%" height={180}>
        <ComposedChart data={data} margin={{ left: -18, right: 8, top: 8 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="month" {...axisProps} interval="preserveStartEnd" />
          <YAxis {...axisProps} unit={s.unit} domain={[0, 'auto']} />
          <Tooltip contentStyle={tooltipStyle} formatter={v => fmt(typeof v === "number" ? v : null, s.unit)} />
          <ReferenceLine y={s.goal} stroke={chartColors.green} strokeDasharray="4 4" label={{ value: 'meta', position: 'insideTopRight', fill: 'var(--muted)', fontSize: 11 }} />
          <Line dataKey="real" name="Real" stroke={chartColors.lilac} strokeWidth={2.5} dot={false} connectNulls />
          <Line dataKey="proj" name="Projeção" stroke={chartColors.lilac} strokeWidth={2} strokeDasharray="5 5" dot={false} connectNulls />
        </ComposedChart>
      </ResponsiveContainer>
    </Card>
  )
}

/** Para onde cada indicador está indo, se o ritmo dos últimos 6 meses continuar. */
export function Trend() {
  const { period, settings, squads } = useStore()
  const scoped = useScoped()
  const end = period.months[period.months.length - 1]
  const goals = goalsFor(settings, squads.length === 1 ? squads[0] : undefined)
  const series = useMemo(() => trends(scoped, end, goals), [scoped, end, goals])
  return (
    <>
      <PageHeader title="Tendência" description="Para onde cada indicador vai se o ritmo dos últimos 6 meses continuar." context={`até ${monthLabel(end)}`} />
      <div className="grid">
        {series.map(s => <TrendCard key={s.id} s={s} />)}
        <Card span={12}>
          <p className="muted small">A projeção é uma reta traçada pelos últimos 6 meses: serve para ver a direção, não para prometer data. Meses sem entregas ficam de fora da conta.</p>
        </Card>
      </div>
    </>
  )
}
