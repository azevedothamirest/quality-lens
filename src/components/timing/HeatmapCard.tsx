import { useMemo, useState } from 'react'
import { Card } from '../Card'
import { Segmented } from '../Segmented'
import { usePaged } from '../../hooks/usePaged'
import type { Issue, MonthKey } from '../../core/types'
import { monthLabel } from '../../core/period'
import { heatmap } from '../../core/timing'
import { plural } from '../../core/text'

/** Mapa de calor de bugs por épico ou componente ao longo dos meses. */
export function HeatmapCard({ issues, months }: { issues: Issue[]; months: MonthKey[] }) {
  const [by, setBy] = useState<'epic' | 'component'>('component')
  const shownMonths = months.slice(-12)
  const map = useMemo(() => heatmap(issues, shownMonths, by), [issues, shownMonths, by])
  const page = usePaged(map.rows)
  return (
    <Card title="Onde o produto é mais frágil" right={<Segmented value={by} onChange={setBy} options={[{ id: 'component', label: 'Por componente' }, { id: 'epic', label: 'Por épico' }]} />}>
      {map.rows.length ? (
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Tabela (role para o lado se precisar)">
          <table className="heat">
            <thead className="mono"><tr><th>{by === 'epic' ? 'Épico' : 'Componente'}</th>{shownMonths.map(m => <th key={m}>{monthLabel(m)}</th>)}<th>Total</th></tr></thead>
            <tbody>
              {page.items.map(r => (
                <tr key={r.group}>
                  <td><strong>{r.group}</strong></td>
                  {shownMonths.map(m => {
                    const n = r.cells.get(m) ?? 0
                    return <td key={m} className="heat-cell" style={{ ['--a' as string]: n / map.max }} title={`${plural(n, 'bug')} em ${monthLabel(m)}`}>{n || ''}</td>
                  })}
                  <td><strong>{r.total}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="muted">Nenhum bug no período.</p>}
      {page.pager}
    </Card>
  )
}
