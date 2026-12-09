import type { ReactNode } from 'react'

export type KpiTone = 'ok' | 'warn' | 'crit' | 'na'

export function Card({ title, span = 12, children, right }: { title?: string; span?: number; children: ReactNode; right?: ReactNode }) {
  return (
    <section className={`card span-${span}`}>
      {(title || right) && (
        <div className="card-head">
          {title && <h2 className="mono">{title}</h2>}
          {right}
        </div>
      )}
      {children}
    </section>
  )
}

export function Kpi({ label, value, unit, sub, tone }: { label: string; value: ReactNode; unit?: string; sub?: ReactNode; tone?: KpiTone }) {
  return (
    <section className="card span-3">
      <h2 className="mono">{label}</h2>
      <div className={`kpi tone-${tone ?? 'none'}`}>{value}{unit && <small>{unit}</small>}</div>
      {sub && <div className="sub">{sub}</div>}
    </section>
  )
}

