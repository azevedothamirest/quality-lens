import { describe, expect, it } from 'vitest'
import { comparePeriods, compareTeams, trendOf } from './compare'
import { make } from './testing'

describe('comparar períodos', () => {
  it('sentido bom depende do indicador e variação pequena é estável', () => {
    expect(trendOf(10, 20, true, '')).toBe('better')
    expect(trendOf(10, 20, false, '%')).toBe('worse')
    expect(trendOf(30, 30.8, false, '%')).toBe('same')
    expect(trendOf(null, 5, true, '')).toBe('na')
  })

  it('compara entregas e retrabalho entre dois meses', () => {
    const issues = make([
      { key: 'GIR-1', created: '2026-04-01T00:00:00Z', resolved: '2026-04-10T00:00:00Z' },
      { key: 'GIR-2', created: '2026-05-01T00:00:00Z', resolved: '2026-05-10T00:00:00Z' },
      { key: 'GIR-3', created: '2026-05-01T00:00:00Z', resolved: '2026-05-12T00:00:00Z' },
      { key: 'GIR-9', type: 'Bug interno', parentKey: 'GIR-1', created: '2026-04-02T00:00:00Z', resolved: '2026-04-05T00:00:00Z' },
    ])
    const rows = Object.fromEntries(comparePeriods(issues, ['2026-04'], ['2026-05']).map(r => [r.id, r]))
    expect(rows.delivered).toMatchObject({ a: 1, b: 2, delta: 1, trend: 'better' })
    expect(rows.rejection).toMatchObject({ a: 100, b: 0, trend: 'better' })
  })

  it('ordena os times do que mais melhorou ao que mais piorou', () => {
    const issues = make([
      { key: 'GIR-1', created: '2026-04-01T00:00:00Z', resolved: '2026-04-10T00:00:00Z' },
      { key: 'GIR-5', type: 'Bug interno', parentKey: 'GIR-1', created: '2026-04-02T00:00:00Z', resolved: '2026-04-03T00:00:00Z' },
      { key: 'GIR-2', created: '2026-05-01T00:00:00Z', resolved: '2026-05-10T00:00:00Z' },
      { key: 'LAV-1', created: '2026-04-01T00:00:00Z', resolved: '2026-04-10T00:00:00Z' },
      { key: 'LAV-2', created: '2026-05-01T00:00:00Z', resolved: '2026-05-10T00:00:00Z' },
      { key: 'LAV-5', type: 'Bug interno', parentKey: 'LAV-2', created: '2026-05-02T00:00:00Z', resolved: '2026-05-03T00:00:00Z' },
    ])
    const r = compareTeams(issues, ['GIR', 'LAV'], ['2026-04'], ['2026-05'])
    expect(r.map(x => [x.squad, x.trend])).toEqual([['GIR', 'better'], ['LAV', 'worse']])
  })
})
