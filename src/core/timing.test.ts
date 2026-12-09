import { describe, expect, it } from 'vitest'
import { classify, defaultSettings, goalsFor } from './classify'
import { parseCsv } from './csv'
import { fixByPriority, fixDays, fmtDays, heatmap, stats, testShare } from './timing'
import type { RawIssue } from './types'

const S = defaultSettings
const make = (list: (Partial<RawIssue> & { key: string })[]) =>
  list.map(r => classify({ type: 'Bug', title: 't', status: 'Done', priority: 'Medium', created: '2026-05-01T00:00:00Z', resolved: '2026-05-05T00:00:00Z', ...r }, S))

describe('tempo de correção', () => {
  it('conta dias da abertura à resolução, só de bugs resolvidos no período', () => {
    const is = make([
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
    const is = make([{ key: 'A-1', type: 'Story', created: '2026-05-01T00:00:00Z', resolved: '2026-05-11T00:00:00Z', testDays: 4 }])
    expect(testShare(is, ['2026-05'])).toBe(40)
    expect(testShare(make([{ key: 'A-2', type: 'Story' }]), ['2026-05'])).toBeNull()
  })
})

describe('mapa de calor', () => {
  it('agrupa bugs por componente e por épico, mais afetados primeiro', () => {
    const is = make([
      { key: 'A-1', components: ['Busca'], epicKey: 'A-9' },
      { key: 'A-2', components: ['Busca', 'Perfil'] },
      { key: 'A-3' },
    ])
    const byComp = heatmap(is, ['2026-05'], 'component')
    expect(byComp.rows.map(r => [r.group, r.total])).toEqual([['Busca', 2], ['Perfil', 1], ['Sem componente', 1]])
    expect(heatmap(is, ['2026-05'], 'epic').rows[0]).toMatchObject({ group: 'Sem épico', total: 2 })
  })
})

describe('metas por time', () => {
  it('usa a meta do time por cima da geral e ignora campos vazios', () => {
    const s = { ...S, teamGoals: { GIR: { rejection: 35 } } }
    expect(goalsFor(s, 'GIR')).toEqual({ ...S.goals, rejection: 35 })
    expect(goalsFor(s, 'LAV')).toEqual(S.goals)
    expect(goalsFor(s)).toEqual(S.goals)
  })
})

describe('CSV com componentes e dias em teste', () => {
  it('lê colunas novas', () => {
    const r = parseCsv('Issue key,Issue Type,Status,Created,Component/s,Component/s,Dias em teste\nGIR-1,Story,Done,2026-05-01,Busca,Perfil,"2,5"')
    expect(r.issues[0].components).toEqual(['Busca', 'Perfil'])
    expect(r.issues[0].testDays).toBe(2.5)
  })
})
