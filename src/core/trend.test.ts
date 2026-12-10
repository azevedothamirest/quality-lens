import { describe, expect, it } from 'vitest'
import { describeOutlook, linearFit, trends } from './trend'
import { make, S } from './testing'

/** Um mês com `n` entregas e `bugs` bugs internos ligados a elas. */
function month(m: string, n: number, bugs: number) {
  const list = Array.from({ length: n }, (_, k) => ({ key: `GIR-${m.replace('-', '')}${k}`, created: `${m}-02T00:00:00Z`, resolved: `${m}-10T00:00:00Z` }))
  const b = Array.from({ length: bugs }, (_, k) => ({ key: `GIR-${m.replace('-', '')}9${k}`, type: 'Bug interno', parentKey: list[k % n].key, created: `${m}-03T00:00:00Z`, resolved: `${m}-04T00:00:00Z` }))
  return [...list, ...b]
}

describe('tendência', () => {
  it('reta dos mínimos quadrados', () => {
    expect(linearFit([{ x: 0, y: 1 }, { x: 1, y: 3 }, { x: 2, y: 5 }])).toEqual({ slope: 2, intercept: 1 })
    expect(linearFit([{ x: 0, y: 1 }])).toBeNull()
  })

  it('retrabalho caindo: diz em que mês bate a meta', () => {
    // 10 entregas por mês; retrabalho 60% → 50% → 40% → 30% (meta 20%)
    const issues = make([...month('2026-03', 10, 6), ...month('2026-04', 10, 5), ...month('2026-05', 10, 4), ...month('2026-06', 10, 3)])
    const r = trends(issues, '2026-06', S.goals, { window: 4 }).find(t => t.id === 'rejection')!
    expect(r.slope).toBe(-10)
    expect(r.outlook).toEqual({ kind: 'reaches', month: '2026-07' })
    expect(describeOutlook(r)).toBe('Nesse ritmo, bate a meta em Jul/26.')
    expect(r.forecast[0]).toEqual({ month: '2026-07', value: 20 })
  })

  it('retrabalho subindo e fora da meta: se afastando', () => {
    const issues = make([...month('2026-03', 10, 3), ...month('2026-04', 10, 4), ...month('2026-05', 10, 5), ...month('2026-06', 10, 6)])
    expect(trends(issues, '2026-06', S.goals, { window: 4 }).find(t => t.id === 'rejection')!.outlook).toEqual({ kind: 'drifting' })
  })

  it('poucos meses com dado: não arrisca previsão', () => {
    const issues = make(month('2026-06', 10, 1))
    expect(trends(issues, '2026-06', S.goals).every(t => t.outlook.kind === 'unknown')).toBe(true)
  })
})
