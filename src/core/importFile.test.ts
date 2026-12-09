import { describe, expect, it } from 'vitest'
import { parseImport } from './importFile'

const item = { key: 'GIR-1', type: 'Story', title: 't', status: 'Done', priority: 'Medium', created: '2026-05-01T00:00:00Z' }

describe('importar arquivo', () => {
  it('lê o arquivo do npm run sync com a origem', () => {
    const r = parseImport('quality-lens-export.json', JSON.stringify({ source: 'trello', generatedAt: '2026-06-01', issues: [item] }))
    expect(r).toMatchObject({ ok: true, source: 'trello', raw: [item] })
  })
  it('lista simples ou origem desconhecida contam como Jira', () => {
    expect(parseImport('x.json', JSON.stringify([item]))).toMatchObject({ ok: true, source: 'jira' })
    expect(parseImport('x.json', JSON.stringify({ source: 'outra', issues: [item] }))).toMatchObject({ ok: true, source: 'jira' })
  })
  it('recusa JSON quebrado ou itens sem chave e data', () => {
    expect(parseImport('x.json', '{')).toMatchObject({ ok: false })
    expect(parseImport('x.json', JSON.stringify([{ title: 'sem chave' }]))).toMatchObject({ ok: false })
    expect(parseImport('x.json', JSON.stringify({ issues: 'nada' }))).toMatchObject({ ok: false })
  })
  it('CSV sem colunas obrigatórias explica o que falta', () => {
    const r = parseImport('export.CSV', 'Foo,Bar\n1,2')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toMatch(/Colunas obrigatórias/)
  })
})
