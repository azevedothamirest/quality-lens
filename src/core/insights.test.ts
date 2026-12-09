import { describe, expect, it } from 'vitest'
import { classify } from './classify'
import { demoIssues } from './demo'
import { generateInsights } from './insights'
import { parsePeriod } from './period'
import { make, S } from './testing'
import type { RawIssue } from './types'

describe('insights', () => {
  const now = '2026-06-15T00:00:00Z'
  it('detecta sequência de rejeição e respeita buracos', () => {
    const list: (Partial<RawIssue> & { key: string })[] = []
    let n = 1
    for (const m of ['2026-01', '2026-02', '2026-04', '2026-05', '2026-06']) {
      for (let k = 0; k < 5; k++) {
        const key = `A-${n++}`
        list.push({ key, created: `${m}-05T00:00:00Z`, resolved: `${m}-10T00:00:00Z` })
        list.push({ key: `A-${n++}`, type: 'Sub-bug', parentKey: key, created: `${m}-05T00:00:00Z`, resolved: `${m}-10T00:00:00Z` })
      }
    }
    const ins = generateInsights(make(list), ['A'], ['2026-06'], S, { now })
    const streak = ins.find(i => i.rule === 'streak-rejection')!
    expect(streak.rows[0].value).toBe('3 meses') // mar/26 ausente quebra a sequência
    expect(streak.rows[0].note).toContain('em curso')
  })
  it('consolida a mesma regra em várias squads num card só', () => {
    const is = make([
      { key: 'A-1', type: 'Bug', priority: 'Highest' },
      { key: 'B-1', type: 'Bug', priority: 'High' },
    ])
    const crit = generateInsights(is, ['A', 'B'], ['2026-05'], S, { now }).filter(i => i.rule === 'critical-bugs')
    expect(crit).toHaveLength(1)
    expect(crit[0].title).toContain('2 de 2 times')
    expect(crit[0].rows).toHaveLength(2)
  })
  it('aging de teste só dispara acima do limite e some com includeNow=false', () => {
    const is = make([{ key: 'A-1', status: 'Em Teste', resolved: undefined, testSince: '2026-06-01T00:00:00Z' }])
    expect(generateInsights(is, ['A'], ['2026-05'], S, { now }).some(i => i.rule === 'test-aging')).toBe(true)
    expect(generateInsights(is, ['A'], ['2026-05'], S, { now, includeNow: false }).some(i => i.rule === 'test-aging')).toBe(false)
  })
  it('ordena críticos antes de atenção e positivos', () => {
    const issues = demoIssues(new Date('2026-12-09')).map(r => classify(r, S))
    const ins = generateInsights(issues, ['GIR', 'ORQ', 'LAV'], parsePeriod('2026').months, S, { now })
    const order = ins.map(i => ({ crit: 0, warn: 1, ok: 2 })[i.tone])
    expect(order).toEqual([...order].sort())
    expect(ins.length).toBeGreaterThan(0)
  })
})
