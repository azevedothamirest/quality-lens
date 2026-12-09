import { describe, expect, it } from 'vitest'
import { addMonths, kindOf, monthOf, parsePeriod, periodIdFor, periodsOfKind } from './period'
import { make } from './testing'

describe('período', () => {
  it('item concluído conta no mês de resolução; aberto, no de criação', () => {
    const [done, open] = make([
      { key: 'A-1', created: '2026-04-28T00:00:00Z', resolved: '2026-05-03T00:00:00Z' },
      { key: 'A-2', status: 'Em Teste', created: '2026-04-28T00:00:00Z' },
    ])
    expect(monthOf(done)).toBe('2026-05')
    expect(monthOf(open)).toBe('2026-04')
  })
  it('calcula trimestre, semestre e anteriores atravessando o ano', () => {
    expect(parsePeriod('2026-Q1').months).toEqual(['2026-01', '2026-02', '2026-03'])
    expect(parsePeriod('2026-Q1').previous(2).map(p => p.id)).toEqual(['2025-Q3', '2025-Q4'])
    expect(parsePeriod('2026-H1').previous(1)[0].id).toBe('2025-H2')
    expect(parsePeriod('2026-01').previous(1)[0].id).toBe('2025-12')
    expect(addMonths('2026-12', 1)).toBe('2027-01')
  })
  it('lista períodos de cada tipo que têm dados, do mais recente ao mais antigo', () => {
    const months = ['2025-11', '2026-02', '2026-07']
    expect(periodsOfKind('month', months).map(p => p.id)).toEqual(['2026-07', '2026-02', '2025-11'])
    expect(periodsOfKind('quarter', months).map(p => p.id)).toEqual(['2026-Q3', '2026-Q1', '2025-Q4'])
    expect(periodsOfKind('half', months).map(p => p.id)).toEqual(['2026-H2', '2026-H1', '2025-H2'])
    expect(periodsOfKind('year', months).map(p => p.label)).toEqual(['2026', '2025'])
  })
  it('troca o tipo mantendo o mesmo momento', () => {
    expect(kindOf('2026-Q4')).toBe('quarter')
    expect(periodIdFor('quarter', '2026-11')).toBe('2026-Q4')
    expect(periodIdFor('month', '2026')).toBe('2026-12')
    expect(periodIdFor('half', '2026-03')).toBe('2026-H1')
  })
})
