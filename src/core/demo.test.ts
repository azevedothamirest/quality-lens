import { describe, expect, it } from 'vitest'
import { demoIssues } from './demo'

describe('demo', () => {
  it('é determinística e gera as três squads', () => {
    const a = demoIssues(new Date('2026-12-09'))
    const b = demoIssues(new Date('2026-12-09'))
    expect(a).toEqual(b)
    expect(new Set(a.map(r => r.key.split('-')[0]))).toEqual(new Set(['GIR', 'ORQ', 'LAV']))
  })
})
