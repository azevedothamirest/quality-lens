import { useId } from 'react'
import type { ReactNode } from 'react'

export type KpiTone = 'ok' | 'warn' | 'crit' | 'na'

/** Cartão da grade. `subtitle` é uma linha menor sob o título, para detalhes como metas e critérios. */
export function Card({ title, subtitle, span = 12, children, right }: { title?: string; subtitle?: ReactNode; span?: number; children: ReactNode; right?: ReactNode }) {
  return (
    <section className={`card span-${span}`}>
      {(title || right) && (
        <div className="card-head">
          {title && (
            <div className="card-title">
              <h2>{title}</h2>
              {subtitle && <p>{subtitle}</p>}
            </div>
          )}
          {right}
        </div>
      )}
      {children}
    </section>
  )
}

export function Kpi({ label, value, unit, sub, tone }: { label: string; value: ReactNode; unit?: string; sub?: ReactNode; tone?: KpiTone }) {
  const id = useId()
  return (
    <section className="card span-3" aria-labelledby={id}>
      <h2 id={id}>{label}</h2>
      <div className={`kpi tone-${tone ?? 'none'}`}>{value}{unit && <small>{unit}</small>}</div>
      {sub && <div className="sub">{sub}</div>}
    </section>
  )
}

