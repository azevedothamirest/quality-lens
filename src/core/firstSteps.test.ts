import { describe, expect, it } from 'vitest'
import { firstSteps } from './firstSteps'
import { make, S } from './testing'

describe('primeiros passos', () => {
  it('aponta o time com menor nota e o indicador mais longe da meta', () => {
    const issues = make([
      { key: 'GIR-1', resolved: '2026-05-10T00:00:00Z' },
      { key: 'GIR-2', resolved: '2026-05-10T00:00:00Z' },
      { key: 'LAV-1', resolved: '2026-05-10T00:00:00Z' },
      { key: 'LAV-2', resolved: '2026-05-10T00:00:00Z' },
      { key: 'LAV-9', type: 'Bug interno', parentKey: 'LAV-1', resolved: '2026-05-11T00:00:00Z' },
      { key: 'LAV-8', type: 'Bug interno', parentKey: 'LAV-2', resolved: '2026-05-11T00:00:00Z' },
    ])
    const steps = firstSteps(issues, ['GIR', 'LAV'], ['2026-05'], S, S.goals, [])
    expect(steps.map(s => s.id)).toEqual(['team', 'indicator', 'goals'])
    expect(steps[0].title).toContain('Lavanda')
    expect(steps[1].title).toContain('retrabalho')
  })
})
