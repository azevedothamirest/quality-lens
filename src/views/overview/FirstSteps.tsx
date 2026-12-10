import { useMemo, useState } from 'react'
import { Card, PageHeader } from '../../components'
import { goalsFor } from '../../core/classify'
import { firstSteps } from '../../core/firstSteps'
import { generateInsights } from '../../core/insights'
import { plural } from '../../core/text'
import { useScoped, useStore } from '../../state'

const KEY = 'quality-lens:primeiros-passos'
const load = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] } }

/** Roteiro de chegada: por onde começar a olhar os dados de um time novo. */
export function FirstSteps() {
  const { period, settings, squads, issues, go } = useStore()
  const scoped = useScoped()
  const goals = goalsFor(settings, squads.length === 1 ? squads[0] : undefined)
  const steps = useMemo(
    () => firstSteps(scoped, squads, period.months, settings, goals, generateInsights(issues, squads, period.months, settings)),
    [scoped, squads, period, settings, goals, issues],
  )
  const [done, setDone] = useState<string[]>(load)
  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter(d => d !== id) : [...done, id]
    setDone(next)
    localStorage.setItem(KEY, JSON.stringify(next))
  }
  const left = steps.filter(s => !done.includes(s.id)).length

  return (
    <>
      <PageHeader title="Primeiros passos" description="Chegou agora? Um roteiro curto de onde olhar primeiro nos dados do time." context={left ? `${plural(left, 'passo')} pela frente` : 'tudo visto'} />
      <div className="grid">
        <Card span={12}>
          <ol className="steps">
            {steps.map((s, i) => {
              const ok = done.includes(s.id)
              return (
                <li key={s.id} className={ok ? 'done' : ''}>
                  <button className="step-check" aria-pressed={ok} aria-label={ok ? `Desmarcar passo ${i + 1}` : `Marcar passo ${i + 1} como visto`} onClick={() => toggle(s.id)}>{ok ? '✓' : i + 1}</button>
                  <div>
                    <h3>{s.title}</h3>
                    <p className="muted">{s.detail}</p>
                  </div>
                  <button className="ghost" onClick={() => go(s.target)}>{s.cta} →</button>
                </li>
              )
            })}
          </ol>
        </Card>
      </div>
    </>
  )
}
