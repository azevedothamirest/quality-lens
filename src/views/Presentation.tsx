import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { FixTimeCard, HeatmapCard, TestTimeCard } from '../components/timing'
import { chartColors, InsightList, ScoreBadge, tooltipStyle } from '../components/ui'
import { goalsFor } from '../core/classify'
import { generateInsights } from '../core/insights'
import { computeMetrics, fmtPct, orgScore, scoreBand, withinGoal } from '../core/metrics'
import { addMonths, monthLabel } from '../core/period'
import { useScoped, useStore } from '../store'

const AUTO_SECONDS = 15

/** Tela cheia passando pelos principais números, para retrospectivas e reuniões. */
export default function Presentation({ onExit }: { onExit: () => void }) {
  const { period, settings, squads, issues } = useStore()
  const scoped = useScoped()
  const g = goalsFor(settings, squads.length === 1 ? squads[0] : undefined)
  const root = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const [auto, setAuto] = useState(false)

  const m = useMemo(() => computeMetrics(scoped, period.months), [scoped, period])
  const per = useMemo(() => squads.map(s => ({ s, m: computeMetrics(scoped.filter(x => x.squad === s), period.months) })), [squads, scoped, period])
  const org = orgScore(per.map(p => ({ metrics: p.m })))
  const ranked = per.filter(p => p.m.score !== null).sort((a, b) => b.m.score! - a.m.score!).slice(0, 8)
  const insights = useMemo(() => generateInsights(issues, squads, period.months, settings).slice(0, 5), [issues, squads, period, settings])
  const last = period.months[period.months.length - 1]
  const trend = Array.from({ length: 12 }, (_, k) => addMonths(last, k - 11)).map(mo => {
    const x = computeMetrics(scoped, [mo])
    return { month: monthLabel(mo), entregas: x.delivered, rejeicao: x.rejection && +x.rejection.toFixed(1), externos: x.externalRate && +x.externalRate.toFixed(1) }
  })
  const marks = settings.milestones.filter(mk => trend.some(t => t.month === monthLabel(mk.month)))
  const teams = squads.map(s => settings.squads[s] ?? s).join(' · ')

  const slides: { title: string; body: ReactNode }[] = [
    {
      title: 'Capa',
      body: (
        <div className="slide-cover">
          <span className="mono muted">Retrospectiva de qualidade · {teams}</span>
          <h1>{period.label}, <span className="mark">em foco</span></h1>
          <p className="muted">Nota da organização: <strong className={`tone-${scoreBand(org.weighted).tone}`}>{org.weighted ?? 'n/d'}</strong> · {scoreBand(org.weighted).label}</p>
        </div>
      ),
    },
    {
      title: 'Os números do período',
      body: (
        <div className="slide-kpis">
          <div><span className="mono muted">Entregas</span><strong>{m.delivered}</strong></div>
          <div><span className="mono muted">Retrabalho · meta {g.rejection}%</span><strong className={withinGoal.rejection(m, g) === false ? 'down' : 'up'}>{fmtPct(m.rejection)}</strong></div>
          <div><span className="mono muted">Bugs em produção · meta {g.external}%</span><strong className={withinGoal.external(m, g) === false ? 'down' : 'up'}>{fmtPct(m.externalRate)}</strong></div>
          <div><span className="mono muted">1º ciclo de QA · meta {g.firstPass}%</span><strong className={withinGoal.firstPass(m, g) === false ? 'down' : 'up'}>{fmtPct(m.firstPass)}</strong></div>
        </div>
      ),
    },
    {
      title: 'Últimos 12 meses',
      body: (
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={trend} margin={{ left: -10, right: 10, top: 20 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="month" stroke="var(--muted)" tickLine={false} axisLine={false} />
            <YAxis yAxisId="l" stroke="var(--muted)" tickLine={false} axisLine={false} />
            <YAxis yAxisId="r" orientation="right" stroke="var(--muted)" tickLine={false} axisLine={false} unit="%" />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend />
            <Bar yAxisId="l" dataKey="entregas" name="Entregas" fill={chartColors.lilac} fillOpacity={0.35} radius={[6, 6, 0, 0]} isAnimationActive={false} />
            {marks.map(mk => <ReferenceLine key={mk.id} yAxisId="l" x={monthLabel(mk.month)} stroke={chartColors.warn} strokeDasharray="4 4" label={{ value: mk.label, position: 'insideTopLeft', fill: 'var(--fg)', fontSize: 14 }} />)}
            <Line yAxisId="r" dataKey="rejeicao" name="% Retrabalho" stroke={chartColors.lilac} strokeWidth={3} dot={false} connectNulls isAnimationActive={false} />
            <Line yAxisId="r" dataKey="externos" name="% Bugs em produção" stroke={chartColors.green} strokeWidth={3} dot={false} connectNulls isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      ),
    },
    {
      title: 'Classificação dos times',
      body: (
        <ol className="slide-rank">
          {ranked.map(r => (
            <li key={r.s}>
              <span className="grow">{settings.squads[r.s] ?? r.s}</span>
              <span className="muted">{r.m.delivered} entregas · retrabalho {fmtPct(r.m.rejection)}</span>
              <ScoreBadge score={r.m.score} />
            </li>
          ))}
        </ol>
      ),
    },
    { title: 'No radar', body: insights.length ? <InsightList insights={insights} /> : <p className="muted">Tudo tranquilo neste período.</p> },
    { title: 'Tempo de correção', body: <div className="grid"><FixTimeCard issues={scoped} months={period.months} /></div> },
    { title: 'Tempo em teste', body: <div className="grid"><TestTimeCard issues={scoped} months={period.months} /></div> },
    { title: 'Onde o produto é mais frágil', body: <div className="grid"><HeatmapCard issues={scoped} months={period.months.length >= 6 ? period.months : Array.from({ length: 6 }, (_, k) => addMonths(last, k - 5))} /></div> },
  ]
  const n = slides.length
  const next = useCallback(() => setI(x => Math.min(n - 1, x + 1)), [n])
  const prev = useCallback(() => setI(x => Math.max(0, x - 1)), [])

  // onExit pode mudar a cada render do pai; a ref evita sair e entrar da tela cheia sem querer.
  const exit = useRef(onExit)
  exit.current = onExit
  useEffect(() => {
    root.current?.requestFullscreen?.().catch(() => {})
    const onFs = () => { if (!document.fullscreenElement) exit.current() }
    document.addEventListener('fullscreenchange', onFs)
    return () => {
      document.removeEventListener('fullscreenchange', onFs)
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    }
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); next() }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') prev()
      else if (e.key === 'Escape') exit.current()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [next, prev])

  useEffect(() => {
    if (!auto) return
    const t = setTimeout(() => setI(x => (x + 1) % n), AUTO_SECONDS * 1000)
    return () => clearTimeout(t)
  }, [auto, i, n])

  return (
    <div className="presentation" ref={root}>
      <header>
        <div className="brand mono"><span className="dot" /> Quality Lens</div>
        <span className="mono muted">{i + 1} / {n}</span>
      </header>
      <section className="slide" key={i}>
        {i > 0 && <h2>{slides[i].title}</h2>}
        <div className="slide-body">{slides[i].body}</div>
      </section>
      <footer>
        <button className="ghost" onClick={prev} disabled={i === 0} aria-label="Slide anterior">‹</button>
        <div className="dots">{slides.map((s, k) => <button key={s.title} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={s.title} />)}</div>
        <button className="ghost" onClick={next} disabled={i === n - 1} aria-label="Próximo slide">›</button>
        <span className="grow" />
        <label className="check"><input type="checkbox" checked={auto} onChange={e => setAuto(e.target.checked)} /> passar sozinho ({AUTO_SECONDS}s)</label>
        <button className="ghost" onClick={onExit}>Sair (Esc)</button>
      </footer>
    </div>
  )
}
