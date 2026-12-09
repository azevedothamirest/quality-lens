import { classify, defaultSettings } from './classify'
import type { Issue, RawIssue } from './types'

/** Ajustes padrão, usados pela maioria dos testes. */
export const S = defaultSettings

type Partial_ = Partial<RawIssue> & { key: string }

/** Base de uma entrega concluída em maio/2026. */
export const DELIVERY: Omit<RawIssue, 'key'> = { type: 'Story', title: 't', status: 'Done', priority: 'Medium', created: '2026-05-10T12:00:00Z', resolved: '2026-05-20T12:00:00Z' }

/** Base de um bug resolvido em 4 dias. */
export const BUG: Omit<RawIssue, 'key'> = { type: 'Bug', title: 't', status: 'Done', priority: 'Medium', created: '2026-05-01T00:00:00Z', resolved: '2026-05-05T00:00:00Z' }

/** Item cru com valores padrão; passe só o que importa para o teste. */
export const raw = (o: Partial_, base = DELIVERY): RawIssue => ({ ...base, ...o })

/** Lista de itens já classificados. Use `make(BUG, [...])` para partir de bugs. */
export function make(list: Partial_[]): Issue[]
export function make(base: Omit<RawIssue, 'key'>, list: Partial_[]): Issue[]
export function make(a: Partial_[] | Omit<RawIssue, 'key'>, b?: Partial_[]): Issue[] {
  const [base, list] = Array.isArray(a) ? [DELIVERY, a] : [a, b ?? []]
  return list.map(o => classify(raw(o, base), S))
}
