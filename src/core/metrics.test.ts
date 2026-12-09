import { describe, expect, it } from 'vitest'
import { computeMetrics, orgScore, qualityScore, scoreBand } from './metrics'
import { make } from './testing'

describe('métricas', () => {
  it('sem entregas → n/d, nunca 0% nem 100%', () => {
    const m = computeMetrics(make([{ key: 'A-1', type: 'Bug' }]), ['2026-05'])
    expect(m.delivered).toBe(0)
    expect(m.rejection).toBeNull()
    expect(m.score).toBeNull()
  })
  it('calcula rejeição, taxa externa, 1º ciclo e flow', () => {
    const is = make([
      { key: 'A-1' }, { key: 'A-2' }, { key: 'A-3' }, { key: 'A-4' },
      { key: 'A-5', status: 'Em Teste', resolved: undefined },
      { key: 'A-9', type: 'Sub-bug', parentKey: 'A-1' },
      { key: 'A-10', type: 'Sub-bug', parentKey: 'A-1' },
      { key: 'A-11', type: 'Bug', priority: 'Highest', parentKey: 'A-2' },
    ])
    const m = computeMetrics(is, ['2026-05'])
    expect(m.delivered).toBe(4)
    expect(m.rejection).toBe(50)
    expect(m.externalRate).toBe(25)
    expect(m.criticalExternal).toBe(1)
    expect(m.firstPass).toBe(75)
    expect(m.flowEfficiency).toBe(80)
    expect(m.completion).toBe(90)
    expect(m.smallSample).toBe(true)
  })
  it('cancelados ficam fora de tudo', () => {
    const m = computeMetrics(make([{ key: 'A-1' }, { key: 'A-2', status: 'Cancelado' }]), ['2026-05'])
    expect(m.delivered).toBe(1)
    expect(m.started).toBe(1)
  })
  it('score é limitado a 0–100 e tem faixas', () => {
    expect(qualityScore(0, 0, 0)).toBe(100)
    expect(qualityScore(200, 100, 50)).toBe(0)
    expect(qualityScore(20, 10, 0)).toBe(75)
    expect(scoreBand(96).label).toBe('Excelente')
    expect(scoreBand(null).label).toBe('n/d')
  })
  it('score da org é ponderado por entregas e avisa divergência', () => {
    const mk = (score: number, delivered: number) => ({ metrics: { score, delivered } as never })
    const o = orgScore([mk(68, 33), mk(36, 21), mk(0, 14)])
    expect(o.weighted).toBe(44)
    expect(o.simple).toBe(35)
    expect(o.divergent).toBe(true)
  })
})
