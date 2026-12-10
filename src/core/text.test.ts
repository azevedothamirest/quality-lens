import { describe, expect, it } from 'vitest'
import { agree, plural } from './text'

describe('concordância', () => {
  it('singular só para 1', () => {
    expect(plural(1, 'bug')).toBe('1 bug')
    expect(plural(0, 'bug')).toBe('0 bugs')
    expect(plural(3, 'mês', 'meses')).toBe('3 meses')
    expect(plural(1200, 'item', 'itens')).toBe('1.200 itens')
    expect(agree(4, 'piorou', 'pioraram')).toBe('pioraram')
  })
})
