import { monthLabel } from '../core/period'
import type { Issue } from '../core/types'
import { usePaged } from '../hooks/usePaged'
import { useStore } from '../state'
import { KIND_LABEL, PRIORITY_LABEL, STAGE_LABEL } from './labels'

export function IssueTable({ issues, showKind, empty = 'Nada por aqui.' }: { issues: Issue[]; showKind?: boolean; empty?: string }) {
  const { settings } = useStore()
  const { items, pager } = usePaged(issues)
  if (!issues.length) return <p className="muted">{empty}</p>
  return (
    <>
    <div className="table-wrap" tabIndex={0} role="region" aria-label="Tabela (role para o lado se precisar)">
      <table>
        <thead className="mono">
          <tr>
            <th>Chave</th><th>Título</th><th>Time</th>{showKind && <th>Tipo</th>}<th>Etapa</th><th>Prioridade</th><th>Origem</th><th>Mês</th>
          </tr>
        </thead>
        <tbody>
          {items.map(i => (
            <tr key={i.key}>
              <td className="mono-cell">{i.key}</td>
              <td>{i.title}</td>
              <td>{settings.squads[i.squad] ?? i.squad}</td>
              {showKind && <td>{KIND_LABEL[i.kind]}</td>}
              <td><span className={`stage st-${i.stage}`}>{STAGE_LABEL[i.stage]}</span></td>
              <td><span className={`prio p-${i.priority}`}>{PRIORITY_LABEL[i.priority]}</span></td>
              <td className="mono-cell muted">{i.parentKey ?? i.epicKey ?? '—'}</td>
              <td className="muted">{monthLabel((i.resolved ?? i.created).slice(0, 7))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {pager}
    </>
  )
}

