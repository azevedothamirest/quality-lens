import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { FixTimeCard, HeatmapCard, TestTimeCard } from '../components/timing'
import { chartColors, InsightList, ScoreBadge, tooltipStyle } from '../components/ui'
import { goalsFor } from '../core/classify'
import { generateInsights } from '../core/insights'
import { computeMetrics, fmtPct, orgScore, scoreBand, withinGoal } from '../core/metrics'
import { addMonths, monthLabel, parsePeriod } from '../core/period'
import { useStore } from '../store'

const AUTO_SECONDS = 15

export type SlideId = 'cover' | 'numbers' | 'trend' | 'ranking' | 'radar' | 'fix' | 'test' | 'heat'

export const SLIDES: { id: SlideId; label: string }[] = [
  { id: 'cover', label: 'Capa' },
  { id: 'numbers', label: 'Os números do período' },
  { id: 'trend', label: 'Últimos 12 meses' },
  { id: 'ranking', label: 'Classificação dos times' },
  { id: 'radar', label: 'No radar' },
  { id: 'fix', label: 'Tempo de correção' },
  { id: 'test', label: 'Tempo em teste' },
  { id: 'heat', label: 'Onde o produto é mais frágil' },
]

export interface PresentConfig {
  title: string
  periodId: string
  teams: string[]
  slides: SlideId[]
  /** 0 = só avança manualmente */
  autoSeconds: number
}

const KEY = 'quality-lens:presentation'

/** Popup para escolher o que apresentar. Lembra a última escolha de título, slides e tempo. */
export function PresentSetup({ onStart, onClose }: { onStart: (c: PresentConfig) => void; onClose: () => void }) {
  const { options, period, squads, allSquads, settings } = useStore()
  const [c, setC] = useState<PresentConfig>(() => {
    let saved: Partial<PresentConfig> = {}
    try { saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { /* ignora */ }
    return {
      title: saved.title ?? 'Retrospectiva de qualidade',
      periodId: period.id,
      teams: squads.length === allSquads.length ? [] : squads,
      slides: saved.slides?.length ? saved.slides : SLIDES.map(x => x.id),
      autoSeconds: saved.autoSeconds ?? 0,
    }
  })
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter(x => x !== v) : [...list, v])
  const start = () => {
    localStorage.setItem(KEY, JSON.stringify({ title: c.title, slides: c.slides, autoSeconds: c.autoSeconds }))
    onStart({ ...c, slides: SLIDES.map(x => x.id).filter(id => c.slides.includes(id)) })
  }
  return (
    <dialog ref={ref} className="modal" onClose={onClose} onClick={e => e.target === ref.current && ref.current?.close()}>
      <header>
        <h2>Configurar apresentação</h2>
        <button className="ghost" onClick={() => ref.current?.close()} aria-label="Fechar">✕</button>
      </header>
      <div className="modal-body">
        <fieldset>
          <legend className="mono">Conteúdo</legend>
          <label className="field">
            <span className="mono">Título da capa</span>
            <input value={c.title} maxLength={60} onChange={e => setC({ ...c, title: e.target.value })} />
          </label>
          <label className="field">
            <span className="mono">Período</span>
            <select value={c.periodId} onChange={e => setC({ ...c, periodId: e.target.value })}>
              {options.map(g => (
                <optgroup key={g.year} label={g.year}>
                  {g.options.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <div className="field">
            <span className="mono">Times · nenhum marcado = todos</span>
            <div className="check-list">
              {allSquads.map(t => (
                <label key={t} className="check"><input type="checkbox" checked={c.teams.includes(t)} onChange={() => setC({ ...c, teams: toggle(c.teams, t) })} /> {settings.squads[t] ?? t}</label>
              ))}
            </div>
          </div>
          <label className="field">
            <span className="mono">Passar sozinho</span>
            <select value={c.autoSeconds} onChange={e => setC({ ...c, autoSeconds: Number(e.target.value) })}>
              <option value={0}>Não, eu passo os slides</option>
              {[10, 15, 30, 60].map(n => <option key={n} value={n}>A cada {n} segundos</option>)}
            </select>
          </label>
        </fieldset>
        <fieldset>
          <legend className="mono">Slides</legend>
          <div className="check-list column">
            {SLIDES.map(x => (
              <label key={x.id} className="check"><input type="checkbox" checked={c.slides.includes(x.id)} onChange={() => setC({ ...c, slides: toggle(c.slides, x.id) })} /> {x.label}</label>
            ))}
          </div>
          <div className="row">
            <button className="link mono" onClick={() => setC({ ...c, slides: SLIDES.map(x => x.id) })}>marcar todos</button>
          </div>
        </fieldset>
      </div>
      <footer>
        <span className="muted small">{c.slides.length} slide{c.slides.length === 1 ? '' : 's'} · setas para navegar · Esc para sair</span>
        <span className="grow" />
        <button className="ghost" onClick={() => ref.current?.close()}>Cancelar</button>
        <button className="pill" disabled={!c.slides.length} onClick={start}>Começar</button>
      </footer>
    </dialog>
  )
}

/** Tela cheia passando pelos principais números, para retrospectivas e reuniões. */
export default function Presentation({ config, onExit }: { config: PresentConfig; onExit: () => void }) {
  const { settings, issues, allSquads } = useStore()
  const period = parsePeriod(config.periodId)
  const squads = useMemo(() => (config.teams.length ? config.teams : allSquads), [config.teams, allSquads])
  const scoped = useMemo(() => issues.filter(x => squads.includes(x.squad)), [issues, squads])
  const g = goalsFor(settings, squads.length === 1 ? squads[0] : undefined)
  const root = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const [auto, setAuto] = useState(config.autoSeconds > 0)
  const seconds = config.autoSeconds || AUTO_SECONDS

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

  const allSlides: { id: SlideId; title: string; body: ReactNode }[] = [
    {
      id: 'cover',
      title: 'Capa',
      body: (
        <div className="slide-cover">
          <span className="mono muted">{config.title || 'Retrospectiva de qualidade'} · {teams}</span>
          <h1>{period.label}, <span className="mark">em foco</span></h1>
          <p className="muted">Nota da organização: <strong className={`tone-${scoreBand(org.weighted).tone}`}>{org.weighted ?? 'n/d'}</strong> · {scoreBand(org.weighted).label}</p>
        </div>
      ),
    },
    {
      id: 'numbers',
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
      id: 'trend',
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
      id: 'ranking',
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
    { id: 'radar', title: 'No radar', body: insights.length ? <InsightList insights={insights} /> : <p className="muted">Tudo tranquilo neste período.</p> },
    { id: 'fix', title: 'Tempo de correção', body: <div className="grid"><FixTimeCard issues={scoped} months={period.months} teams={squads} /></div> },
    { id: 'test', title: 'Tempo em teste', body: <div className="grid"><TestTimeCard issues={scoped} months={period.months} teams={squads} /></div> },
    { id: 'heat', title: 'Onde o produto é mais frágil', body: <div className="grid"><HeatmapCard issues={scoped} months={period.months.length >= 6 ? period.months : Array.from({ length: 6 }, (_, k) => addMonths(last, k - 5))} /></div> },
  ]
  const slides = allSlides.filter(x => config.slides.includes(x.id))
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
    const t = setTimeout(() => setI(x => (x + 1) % n), seconds * 1000)
    return () => clearTimeout(t)
  }, [auto, i, n, seconds])

  return (
    <div className="presentation" ref={root}>
      <header>
        <div className="brand mono"><span className="dot" /> Quality Lens</div>
        <span className="mono muted">{i + 1} / {n}</span>
      </header>
      <section className="slide" key={i}>
        {slides[i].id !== 'cover' && <h2>{slides[i].title}</h2>}
        <div className="slide-body">{slides[i].body}</div>
      </section>
      <footer>
        <button className="ghost" onClick={prev} disabled={i === 0} aria-label="Slide anterior">‹</button>
        <div className="dots">{slides.map((s, k) => <button key={s.title} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={s.title} />)}</div>
        <button className="ghost" onClick={next} disabled={i === n - 1} aria-label="Próximo slide">›</button>
        <span className="grow" />
        <label className="check"><input type="checkbox" checked={auto} onChange={e => setAuto(e.target.checked)} /> passar sozinho ({seconds}s)</label>
        <button className="ghost" onClick={onExit}>Sair (Esc)</button>
      </footer>
    </div>
  )
}
