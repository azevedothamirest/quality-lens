import { describe, expect, it } from 'vitest'
import { goalsFor, priorityOf, stageOf } from './classify'
import { make, S } from './testing'

describe('classificação', () => {
  it('mapeia status em pt/en e manda o desconhecido para dev', () => {
    expect(stageOf('Concluído', S.rules)).toBe('done')
    expect(stageOf('Ready for QA', S.rules)).toBe('test')
    expect(stageOf('  BACKLOG ', S.rules)).toBe('backlog')
    expect(stageOf('Cancelado', S.rules)).toBe('cancelled')
    expect(stageOf('Status Inventado', S.rules)).toBe('dev')
  })
  it('normaliza prioridade', () => {
    expect(priorityOf('Crítica')).toBe('highest')
    expect(priorityOf('Alta')).toBe('high')
    expect(priorityOf('???')).toBe('medium')
  })
  it('classifica tipo e label de bug interno', () => {
    const [a, b, c, d] = make([{ key: 'A-1', type: 'Bug' }, { key: 'A-2', type: 'Sub-bug' }, { key: 'A-3', type: 'Task', labels: ['bug-interno'] }, { key: 'A-4', type: 'Epic' }])
    expect([a.kind, b.kind, c.kind, d.kind]).toEqual(['externalBug', 'internalBug', 'internalBug', 'ignored'])
  })
  it('só guarda resolved quando concluído', () => {
    const [i] = make([{ key: 'A-1', status: 'Em Teste' }])
    expect(i.resolved).toBeUndefined()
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
