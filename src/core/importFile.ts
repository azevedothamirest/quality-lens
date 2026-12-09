import { parseCsv } from './csv'
import type { RawIssue, Source } from './types'

export type ImportResult =
  | { ok: true; raw: RawIssue[]; source: Source; warnings: string[] }
  | { ok: false; error: string }

const SYNC_SOURCES: Source[] = ['jira', 'trello', 'azure']

/**
 * Lê um arquivo importado em Ajustes:
 *  - .json gerado pelo `npm run sync` ({ source, issues }) ou uma lista simples de itens;
 *  - .csv exportado do Jira.
 */
export function parseImport(fileName: string, text: string): ImportResult {
  if (fileName.toLowerCase().endsWith('.json')) return parseJson(text)
  const r = parseCsv(text)
  if (r.missing.length) return { ok: false, error: `Colunas obrigatórias não encontradas: ${r.missing.join(', ')}.` }
  return { ok: true, raw: r.issues, source: 'csv', warnings: r.errors }
}

function parseJson(text: string): ImportResult {
  const invalid = { ok: false, error: 'Arquivo inválido: use o quality-lens-export.json gerado pelo npm run sync.' } as const
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return invalid
  }
  const wrapper = !Array.isArray(parsed) && typeof parsed === 'object' && parsed !== null ? (parsed as { source?: string; issues?: unknown }) : null
  const raw = Array.isArray(parsed) ? parsed : wrapper?.issues
  if (!Array.isArray(raw) || !raw.every(isRawIssue)) return invalid
  const source = SYNC_SOURCES.find(s => s === wrapper?.source) ?? 'jira'
  return { ok: true, raw, source, warnings: [] }
}

const isRawIssue = (x: unknown): x is RawIssue =>
  typeof x === 'object' && x !== null && typeof (x as RawIssue).key === 'string' && typeof (x as RawIssue).created === 'string'
