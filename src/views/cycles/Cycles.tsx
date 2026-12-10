import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { axisProps, Card, chartColors, PageHeader, Pager, Segmented, tooltipStyle } from '../../components'
import { goalsFor } from '../../core/classify'
import { fmtPct } from '../../core/metrics'
import { cycles, type CycleKind } from '../../core/sprints'
import { plural } from '../../core/text'
import { useScoped, useStore } from '../../state'

const SIZE = 10

/** A mesma leitura de qualidade, recortada por sprint ou por versão lançada. */
export function Cycles() {
  const { period, settings, squads } = useStore()
  const scoped = useScoped()
  const goals = goalsFor(settings, squads.length === 1 ? squads[0] : undefined)
  const [by, setBy] = useState<CycleKind>('sprint')
  const [page, setPage] = useState(0)
  const rows = useMemo(() => cycles(scoped, by, period.months), [scoped, by, period])
  const newest = useMemo(() => [...rows].reverse(), [rows])
  const pages = Math.ceil(newest.length / SIZE)
  const shown = newest.slice(page * SIZE, page * SIZE + SIZE)
  const chart = rows.slice(-12).map(r => ({ name: r.name, retrabalho: r.rejection }))
  const word = by === 'sprint' ? plural(rows.length, 'sprint') : plural(rows.length, 'versão', 'versões')

  return (
    <>
      <PageHeader title="Sprints e versões" description="A qualidade de cada sprint ou versão lançada, com os bugs ligados às entregas dela." context={word} />
      <div className="grid">
        <Card span={12} title={by === 'sprint' ? 'Retrabalho por sprint' : 'Retrabalho por versão'} subtitle={`Meta: até ${fmtPct(goals.rejection)}. Últimos 12 do período.`}
          right={<Segmented value={by} onChange={v => { setBy(v); setPage(0) }} options={[{ id: 'sprint', label: 'Sprints' }, { id: 'release', label: 'Versões' }]} />}>
          {rows.length === 0 ? (
            <p className="muted">Nenhuma entrega concluída com {by === 'sprint' ? 'sprint' : 'versão'} neste período. No Jira isso vem do campo de sprint e da “Fix version”; no Azure, da iteração; no Trello, das etiquetas “sprint:” e “versão:”.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chart} margin={{ left: -18, right: 8, top: 8 }}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="name" {...axisProps} interval="preserveStartEnd" />
                <YAxis {...axisProps} unit="%" />
                <Tooltip contentStyle={tooltipStyle} formatter={v => fmtPct(typeof v === 'number' ? v : null, 1)} />
                <ReferenceLine y={goals.rejection} stroke={chartColors.green} strokeDasharray="4 4" />
                <Bar dataKey="retrabalho" name="Retrabalho" fill={chartColors.lilac} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
        {rows.length > 0 && (
          <Card span={12} title="Detalhe" subtitle="Do mais recente para o mais antigo">
            <div className="table-wrap" tabIndex={0} role="region" aria-label="Tabela (role para o lado se precisar)">
              <table>
                <thead className="mono"><tr><th>{by === 'sprint' ? 'Sprint' : 'Versão'}</th><th className="num">Entregas</th><th className="num">Bugs internos</th><th className="num">Retrabalho</th><th className="num">Bugs em produção</th><th className="num">1º ciclo</th></tr></thead>
                <tbody>
                  {shown.map(r => (
                    <tr key={r.name}>
                      <td><strong>{r.name}</strong></td>
                      <td className="num">{r.delivered}</td>
                      <td className="num">{r.internalBugs}</td>
                      <td className={`num ${r.rejection > goals.rejection ? 'down' : ''}`}>{fmtPct(r.rejection)}</td>
                      <td className={`num ${r.external > goals.external ? 'down' : ''}`}>{r.externalBugs} · {fmtPct(r.external)}</td>
                      <td className={`num ${r.firstPass < goals.firstPass ? 'down' : ''}`}>{fmtPct(r.firstPass)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={page} pages={pages} total={newest.length} size={SIZE} onChange={setPage} />
          </Card>
        )}
      </div>
    </>
  )
}
