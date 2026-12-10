import { useMemo, useState } from 'react'
import { Card, InsightCard, Segmented } from '../../components'
import { generateInsights, type Tone } from '../../core/insights'
import { usePaged } from '../../hooks/usePaged'
import { useStore } from '../../state'

export function Alerts() {
  const { period, settings, squads, issues } = useStore()
  const [tone, setTone] = useState<'all' | Tone>('all')
  const g = settings.goals
  const insights = useMemo(() => generateInsights(issues, squads, period.months, settings), [issues, squads, period, settings])
  const shown = tone === 'all' ? insights : insights.filter(i => i.tone === tone)
  const insPage = usePaged(shown)
  const count = (t: Tone) => insights.filter(i => i.tone === t).length

  return (
    <>
      <section className="hero compact">
        <span className="mono muted">Alertas automáticos · {period.label}</span>
        <h1>Onde <span className="mark">dói</span> agora</h1>
      </section>
      <div className="grid">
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
