import { useMemo, useState } from 'react'
import { agree, Card, PageHeader, PeriodPicker, plural } from '../../components'
import { comparePeriods, compareTeams, type CompareRow, type Trend } from '../../core/compare'
import { parsePeriod } from '../../core/period'
import { fmtDays } from '../../core/timing'
import { useStore } from '../../state'

const TREND: Record<Trend, { icon: string; cls: string; label: string; one: string; many: string }> = {
  better: { icon: '▲', cls: 'up', label: 'melhorou', one: 'melhorou', many: 'melhoraram' },
  worse: { icon: '▼', cls: 'down', label: 'piorou', one: 'piorou', many: 'pioraram' },
  same: { icon: '=', cls: 'muted', label: 'estável', one: 'ficou estável', many: 'ficaram estáveis' },
  na: { icon: '·', cls: 'muted', label: 'sem dado', one: 'sem dado', many: 'sem dado' },
}

const num = (v: number, digits = 1) => v.toLocaleString('pt-BR', { maximumFractionDigits: digits })

function fmt(v: number | null, unit: CompareRow['unit']) {
  if (v === null) return 'n/d'
  if (unit === '%') return `${num(v)}%`
  if (unit === 'dias') return fmtDays(v)
  return num(v, 0)
}

function fmtDelta(r: Pick<CompareRow, 'delta' | 'unit'>) {
  if (r.delta === null) return '—'
  const sign = r.delta > 0 ? '+' : r.delta < 0 ? '−' : ''
  const abs = Math.abs(r.delta)
  if (r.unit === '%') return `${sign}${num(abs)} p.p.`
  if (r.unit === 'dias') return `${sign}${num(abs)} ${abs === 1 ? 'dia' : 'dias'}`
  return `${sign}${num(abs, 0)}`
}

function Variation({ row }: { row: Pick<CompareRow, 'delta' | 'unit' | 'trend'> }) {
  const t = TREND[row.trend]
  return <span className={t.cls} title={t.label}>{t.icon} {fmtDelta(row)}</span>
}

/** Dois períodos lado a lado: o que melhorou, o que piorou e como cada time andou. */
export function Compare() {
  const { issues, allSquads, settings, period } = useStore()
  const [after, setAfter] = useState(period.id)
  const [before, setBefore] = useState(() => period.previous(1)[0].id)
  const months = useMemo(() => [...new Set(issues.map(i => (i.resolved ?? i.created).slice(0, 7)))].sort(), [issues])
  const a = parsePeriod(before)
  const b = parsePeriod(after)

  const rows = useMemo(() => comparePeriods(issues, a.months, b.months), [issues, a, b])
  const teams = useMemo(() => compareTeams(issues, allSquads, a.months, b.months), [issues, allSquads, a, b])
  const by = (t: Trend) => rows.filter(r => r.trend === t)
  const name = (s: string) => settings.squads[s] ?? s

  return (
    <>
      <PageHeader title="Comparar períodos" description="Dois períodos lado a lado: o que melhorou e o que piorou." context={`${a.label} → ${b.label}`} />
      <div className="grid">
        <Card title="Períodos" span={12}>
          <div className="compare-pickers">
            <div className="field">
              <span className="mono">Antes</span>
              <PeriodPicker value={before} months={months} onChange={setBefore} />
            </div>
            <button className="ghost" onClick={() => { setBefore(after); setAfter(before) }} aria-label="Inverter períodos" title="Inverter">⇄</button>
            <div className="field">
              <span className="mono">Depois</span>
              <PeriodPicker value={after} months={months} onChange={setAfter} />
            </div>
          </div>
          {before === after && <p className="muted small">Os dois lados estão iguais: escolha períodos diferentes.</p>}
        </Card>

        <Card title="Resumo" span={12}>
          <div className="compare-summary">
            {(['better', 'worse', 'same'] as const).map(t => (
              <div key={t}>
                <strong className={TREND[t].cls}>{TREND[t].icon} {plural(by(t).length, 'indicador', 'indicadores')} {agree(by(t).length, TREND[t].one, TREND[t].many)}</strong>
                <span className="muted small">{by(t).map(r => r.label).join(' · ') || '—'}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Indicadores" span={8}>
          <div className="table-wrap" tabIndex={0} role="region" aria-label="Tabela (role para o lado se precisar)">
            <table>
              <thead className="mono"><tr><th>Indicador</th><th>{a.label}</th><th>{b.label}</th><th>Variação</th></tr></thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.id}>
                    <td><strong>{r.label}</strong></td>
                    <td className="muted">{fmt(r.a, r.unit)}</td>
                    <td>{fmt(r.b, r.unit)}</td>
                    <td><Variation row={r} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Nota por time" span={4}>
          <div className="table-wrap" tabIndex={0} role="region" aria-label="Tabela (role para o lado se precisar)">
            <table>
              <thead className="mono"><tr><th>Time</th><th>Antes</th><th>Depois</th><th /></tr></thead>
              <tbody>
                {teams.map(t => (
                  <tr key={t.squad}>
                    <td><strong>{name(t.squad)}</strong></td>
                    <td className="muted">{t.a ?? 'n/d'}</td>
                    <td>{t.b ?? 'n/d'}</td>
                    <td><Variation row={{ delta: t.delta, unit: '', trend: t.trend }} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted small">Do que mais melhorou ao que mais piorou. Variações de até 1 p.p. (ou meio dia) contam como estáveis.</p>
        </Card>
      </div>
    </>
  )
}
