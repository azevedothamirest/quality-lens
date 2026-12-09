import { describe, expect, it } from 'vitest'
import { classify, defaultSettings, priorityOf, stageOf } from './classify'
import { parseCsv, parseDate } from './csv'
import { demoIssues } from './demo'
import { generateInsights } from './insights'
import { computeMetrics, orgScore, qualityScore, scoreBand } from './metrics'
import { addMonths, monthOf, parsePeriod, periodOptions } from './period'
import type { Issue, RawIssue } from './types'

const S = defaultSettings
const raw = (o: Partial<RawIssue> & { key: string }): RawIssue => ({ type: 'Story', title: 't', status: 'Done', priority: 'Medium', created: '2026-05-10T12:00:00Z', resolved: '2026-05-20T12:00:00Z', ...o })
const make = (list: (Partial<RawIssue> & { key: string })[]): Issue[] => list.map(r => classify(raw(r), S))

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
  it('gera opções agrupadas por ano, mais recente primeiro', () => {
    const o = periodOptions(['2025-11', '2026-02'])
    expect(o.map(g => g.year)).toEqual(['2026', '2025'])
    expect(o[0].options[0].id).toBe('2026')
  })
})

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
    expect(crit[0].title).toContain('2 de 2 squads')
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

describe('demo', () => {
  it('é determinística e gera as três squads', () => {
    const a = demoIssues(new Date('2026-12-09'))
    const b = demoIssues(new Date('2026-12-09'))
    expect(a).toEqual(b)
    expect(new Set(a.map(r => r.key.split('-')[0]))).toEqual(new Set(['GIR', 'ORQ', 'LAV']))
  })
})

describe('CSV', () => {
  it('lê export do Jira com colunas repetidas e datas no formato do Jira', () => {
    const csv = [
      'Issue key,Issue Type,Summary,Status,Priority,Created,Resolved,Parent,Labels,Labels',
      'GIR-1,Story,"Busca, com vírgula",Done,High,12/Nov/26 3:41 PM,14/Nov/26 9:00 AM,,a,b',
      'GIR-2,Sub-bug,Erro,Done,Medium,13/Nov/26 10:00 AM,13/Nov/26 11:00 AM,GIR-1,,',
      ',Bug,sem chave,Done,Low,13/Nov/26 10:00 AM,,,,',
    ].join('\n')
    const r = parseCsv(csv)
    expect(r.issues).toHaveLength(2)
    expect(r.errors).toHaveLength(1)
    expect(r.issues[0].title).toBe('Busca, com vírgula')
    expect(r.issues[0].labels).toEqual(['a', 'b'])
    expect(r.issues[0].created).toBe('2026-11-12T15:41:00.000Z')
    expect(r.issues[1].parentKey).toBe('GIR-1')
  })
  it('aponta colunas obrigatórias ausentes', () => {
    expect(parseCsv('Summary,Status\nx,Done').missing).toEqual(['key', 'type', 'created'])
  })
  it('entende datas em pt-BR e ISO', () => {
    expect(parseDate('05/03/2026')).toBe('2026-03-05T12:00:00.000Z')
    expect(parseDate('12/Out/26 10:00')).toBe('2026-10-12T10:00:00.000Z')
    expect(parseDate('2026-11-12T10:00:00Z')).toBe('2026-11-12T10:00:00.000Z')
    expect(parseDate('')).toBeUndefined()
  })
})
