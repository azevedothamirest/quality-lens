import { describe, expect, it } from 'vitest'
import { parseCsv, parseDate } from './csv'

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

describe('CSV com componentes e dias em teste', () => {
  it('lê colunas novas', () => {
    const r = parseCsv('Issue key,Issue Type,Status,Created,Component/s,Component/s,Dias em teste\nGIR-1,Story,Done,2026-05-01,Busca,Perfil,"2,5"')
    expect(r.issues[0].components).toEqual(['Busca', 'Perfil'])
    expect(r.issues[0].testDays).toBe(2.5)
  })
})
