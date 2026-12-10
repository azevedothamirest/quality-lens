import { describe, expect, it } from 'vitest'
import { cycles } from './sprints'
import { make } from './testing'

describe('sprints e versões', () => {
  const issues = make([
    { key: 'GIR-1', resolved: '2026-05-05T00:00:00Z', sprint: 'Sprint 1', release: 'v1' },
    { key: 'GIR-2', resolved: '2026-05-06T00:00:00Z', sprint: 'Sprint 1', release: 'v1' },
    { key: 'GIR-3', resolved: '2026-05-20T00:00:00Z', sprint: 'Sprint 2', release: 'v1' },
    { key: 'GIR-9', type: 'Bug interno', parentKey: 'GIR-1', resolved: '2026-05-04T00:00:00Z' },
    { key: 'GIR-8', type: 'Bug', parentKey: 'GIR-3', resolved: '2026-05-25T00:00:00Z' },
  ])

  it('agrupa por sprint e liga os bugs pela entrega', () => {
    const [s1, s2] = cycles(issues, 'sprint', ['2026-05'])
    expect(s1).toMatchObject({ name: 'Sprint 1', delivered: 2, internalBugs: 1, rejection: 50, firstPass: 50 })
    expect(s2).toMatchObject({ name: 'Sprint 2', delivered: 1, externalBugs: 1, external: 100 })
  })

  it('agrupa por versão e respeita o período', () => {
    expect(cycles(issues, 'release', ['2026-05'])).toHaveLength(1)
    expect(cycles(issues, 'release', ['2026-06'])).toHaveLength(0)
  })
})
