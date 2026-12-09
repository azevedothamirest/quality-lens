import { describe, expect, it } from 'vitest'
import { fixByPriority, fixDays, fmtDays, heatmap, stats, testShare } from './timing'
import { BUG, make } from './testing'

describe('tempo de correção', () => {
  it('conta dias da abertura à resolução, só de bugs resolvidos no período', () => {
    const is = make(BUG, [
      { key: 'A-1' },
      { key: 'A-2', priority: 'Highest', resolved: '2026-05-02T00:00:00Z' },
      { key: 'A-3', status: 'Em Desenvolvimento', resolved: undefined },
      { key: 'A-4', type: 'Story' },
    ])
    expect(fixDays(is, ['2026-05']).map(x => x.days).sort()).toEqual([1, 4])
    const byP = fixByPriority(is, ['2026-05'])
    expect(byP.map(r => r.priority)).toEqual(['highest', 'medium'])
  })
  it('estatísticas com mediana e 90%', () => {
    const s = stats([1, 2, 3, 4, 5, 6, 7, 8, 9, 100])
    expect(s.median).toBe(5.5)
    expect(s.p90).toBe(9)
    expect(s.max).toBe(100)
    expect(stats([]).avg).toBeNull()
  })
  it('formata dias em português', () => {
    expect(fmtDays(null)).toBe('n/d')
    expect(fmtDays(0.4)).toBe('< 1 dia')
    expect(fmtDays(1)).toBe('1 dia')
    expect(fmtDays(2.5)).toBe('2,5 dias')
  })
})

describe('tempo em teste', () => {
  it('calcula a parte do ciclo gasta em teste', () => {
    const is = make(BUG, [{ key: 'A-1', type: 'Story', created: '2026-05-01T00:00:00Z', resolved: '2026-05-11T00:00:00Z', testDays: 4 }])
    expect(testShare(is, ['2026-05'])).toBe(40)
    expect(testShare(make(BUG, [{ key: 'A-2', type: 'Story' }]), ['2026-05'])).toBeNull()
  })
})

describe('mapa de calor', () => {
  it('agrupa bugs por componente e por épico, mais afetados primeiro', () => {
    const is = make(BUG, [
      { key: 'A-1', components: ['Busca'], epicKey: 'A-9' },
      { key: 'A-2', components: ['Busca', 'Perfil'] },
      { key: 'A-3' },
    ])
    const byComp = heatmap(is, ['2026-05'], 'component')
    expect(byComp.rows.map(r => [r.group, r.total])).toEqual([['Busca', 2], ['Perfil', 1], ['Sem componente', 1]])
    expect(heatmap(is, ['2026-05'], 'epic').rows[0]).toMatchObject({ group: 'Sem épico', total: 2 })
  })
})
