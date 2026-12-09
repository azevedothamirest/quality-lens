import { describe, expect, it } from 'vitest'
// @ts-expect-error módulos .mjs sem tipos
import { timeInTest, testMatcher } from '../../scripts/providers/common.mjs'
// @ts-expect-error módulos .mjs sem tipos
import { mapIssue } from '../../scripts/providers/jira.mjs'
// @ts-expect-error módulos .mjs sem tipos
import { createdFromId, mapCard, parseBoards } from '../../scripts/providers/trello.mjs'
// @ts-expect-error módulos .mjs sem tipos
import { mapWorkItem, parseTeams, prefixFor } from '../../scripts/providers/azure.mjs'
import { classify, defaultSettings } from './classify'

const now = '2026-06-10T00:00:00.000Z'
const isTest = testMatcher({})

describe('tempo em teste a partir das mudanças de status', () => {
  it('soma várias passagens por teste e marca quem ainda está lá', () => {
    const r = timeInTest([
      { at: '2026-06-01T00:00:00Z', to: 'Em Teste' },
      { at: '2026-06-03T00:00:00Z', to: 'Em Desenvolvimento' },
      { at: '2026-06-05T00:00:00Z', to: 'QA' },
    ], isTest, now)
    expect(r.testDays).toBe(7)
    expect(r.testSince).toBe('2026-06-05T00:00:00Z')
  })
  it('aceita lista própria de status de teste', () => {
    const m = testMatcher({ QL_TEST_STATUSES: 'Validação' })
    expect(m('validação')).toBe(true)
    expect(m('Em Teste')).toBe(false)
  })
})

describe('Jira', () => {
  it('converte issue com épico como pai', () => {
    const r = mapIssue({
      key: 'GIR-7',
      fields: {
        summary: 'Busca', issuetype: { name: 'Story' }, status: { name: 'Done' }, priority: { name: 'High' },
        created: '2026-05-01T00:00:00Z', resolutiondate: '2026-05-04T00:00:00Z',
        parent: { key: 'GIR-1', fields: { issuetype: { name: 'Epic' } } }, labels: [], components: [{ name: 'Busca' }],
      },
      changelog: { histories: [{ created: '2026-05-02T00:00:00Z', items: [{ field: 'status', toString: 'Em Teste' }] }, { created: '2026-05-04T00:00:00Z', items: [{ field: 'status', toString: 'Done' }] }] },
    }, { isTest, now })
    expect(r).toMatchObject({ key: 'GIR-7', epicKey: 'GIR-1', parentKey: undefined, components: ['Busca'], testDays: 2 })
  })
})

describe('Trello', () => {
  const lists = new Map([['l1', 'A fazer'], ['l2', 'Em teste'], ['l3', 'Concluído']])
  it('lê quadros, data de criação pelo id e etiquetas', () => {
    expect(parseBoards('abc:gir, def:ORQ')).toEqual([{ id: 'abc', prefix: 'GIR' }, { id: 'def', prefix: 'ORQ' }])
    expect(() => parseBoards('semprefixo')).toThrow()
    expect(createdFromId('6a0f2c80aaaaaaaaaaaaaaaa')).toBe(new Date(0x6a0f2c80 * 1000).toISOString())
  })
  it('converte cartão em bug crítico concluído com componente e épico', () => {
    const card = { id: '6a0f2c80aaaaaaaaaaaaaaaa', idShort: 42, name: 'Erro na busca', idList: 'l3', closed: false, dateLastActivity: '2026-06-09T00:00:00Z',
      labels: [{ name: 'Bug' }, { name: 'Crítica' }, { name: 'comp:Busca' }, { name: 'épico:Nova busca' }] }
    const actions = [
      { date: '2026-06-01T00:00:00Z', data: { card: { id: card.id }, listAfter: { name: 'Em teste' } } },
      { date: '2026-06-04T00:00:00Z', data: { card: { id: card.id }, listAfter: { name: 'Concluído' } } },
    ]
    const r = mapCard(card, { prefix: 'GIR', lists, actions, isTest, doneLists: new Set(['l3']), now })
    expect(r).toMatchObject({ key: 'GIR-42', type: 'Bug', priority: 'Highest', status: 'Concluído', resolved: '2026-06-04T00:00:00Z', components: ['Busca'], epicKey: 'Nova busca', testDays: 3 })
    const issue = classify(r, defaultSettings)
    expect(issue.kind).toBe('externalBug')
    expect(issue.stage).toBe('done')
  })
  it('cartão sem etiqueta de bug é entrega', () => {
    const r = mapCard({ id: '6a0f2c80bbbbbbbbbbbbbbbb', idShort: 1, name: 'Tela', idList: 'l1', labels: [] }, { prefix: 'GIR', lists, isTest, now })
    expect(classify(r, defaultSettings)).toMatchObject({ kind: 'delivery', stage: 'backlog' })
  })
})

describe('Azure DevOps', () => {
  const teams = parseTeams('Loja\\Girassol:GIR,Loja\\Girassol\\Mobile:MOB')
  it('escolhe o time pelo caminho de área mais específico', () => {
    expect(prefixFor('Loja\\Girassol\\Mobile\\Login', teams)).toBe('MOB')
    expect(prefixFor('Loja\\Girassol', teams)).toBe('GIR')
    expect(prefixFor('Loja\\Orquídea', [])).toBe('ORQU')
  })
  it('converte bug com severidade, pai e componente', () => {
    const wi = { id: 77, fields: {
      'System.WorkItemType': 'Bug', 'System.Title': 'Falha', 'System.State': 'Closed', 'System.CreatedDate': '2026-05-01T00:00:00Z',
      'Microsoft.VSTS.Common.ClosedDate': '2026-05-03T00:00:00Z', 'Microsoft.VSTS.Common.Severity': '1 - Critical', 'Microsoft.VSTS.Common.Priority': 3,
      'System.AreaPath': 'Loja\\Girassol\\Checkout', 'System.Parent': 10, 'System.Tags': 'regressão; mobile' } }
    const parents = new Map([[10, { type: 'User Story', area: 'Loja\\Girassol' }]])
    const r = mapWorkItem(wi, { teams, parents, isTest, now })
    expect(r).toMatchObject({ key: 'GIR-77', priority: 'Highest', parentKey: 'GIR-10', resolved: '2026-05-03T00:00:00Z', components: ['Checkout'], labels: ['regressão', 'mobile'] })
    expect(classify(r, defaultSettings)).toMatchObject({ kind: 'externalBug', stage: 'done' })
  })
  it('história com pai Feature vai para épico e é reconhecida como entrega', () => {
    const wi = { id: 5, fields: { 'System.WorkItemType': 'User Story', 'System.State': 'Active', 'System.CreatedDate': '2026-05-01T00:00:00Z', 'System.AreaPath': 'Loja\\Girassol', 'System.Parent': 2, 'Microsoft.VSTS.Common.Priority': 2 } }
    const r = mapWorkItem(wi, { teams, parents: new Map([[2, { type: 'Feature', area: 'Loja\\Girassol' }]]), isTest, now })
    expect(r).toMatchObject({ epicKey: 'GIR-2', parentKey: undefined, priority: 'High', resolved: undefined })
    expect(classify(r, defaultSettings)).toMatchObject({ kind: 'delivery', stage: 'dev' })
  })
})
