import Papa from 'papaparse'
import type { RawIssue } from './types'

/**
 * Lê o CSV exportado do Jira ("Exportar → CSV (todos os campos)") ou qualquer CSV com cabeçalhos parecidos.
 * Aceita nomes em português e inglês; colunas repetidas (ex.: várias "Labels") são juntadas.
 */
const COLUMNS: Record<keyof Omit<RawIssue, 'labels'> | 'labels', string[]> = {
  key: ['issue key', 'key', 'chave', 'chave da item', 'chave do item'],
  type: ['issue type', 'type', 'tipo', 'tipo de item', 'tipo de issue'],
  title: ['summary', 'resumo', 'título', 'titulo', 'title'],
  status: ['status', 'situação', 'situacao'],
  priority: ['priority', 'prioridade'],
  created: ['created', 'criado', 'criada', 'data de criação'],
  resolved: ['resolved', 'resolvido', 'resolvida', 'data de resolução', 'resolution date'],
  parentKey: ['parent', 'parent key', 'parent id', 'pai', 'item pai', 'chave do pai'],
  epicKey: ['epic link', 'custom field (epic link)', 'épico', 'epico', 'link do épico'],
  labels: ['labels', 'rótulos', 'rotulos', 'etiquetas'],
  testSince: ['test since', 'em teste desde'],
  components: ['component/s', 'components', 'component', 'componente', 'componentes'],
  testDays: ['dias em teste', 'tempo em teste', 'test days', 'time in test'],
  sprint: ['sprint', 'iteração', 'iteracao', 'iteration path'],
  release: ['fix version/s', 'fix versions', 'fix version', 'versão', 'versao', 'release'],
}

export interface CsvResult {
  issues: RawIssue[]
  errors: string[]
  missing: string[]
}

/** Datas do Jira vêm em vários formatos ("12/Nov/26 3:41 PM", "2026-11-12 15:41"). */
export function parseDate(v: string | undefined): string | undefined {
  if (!v?.trim()) return undefined
  const s = v.trim()
  const iso = Date.parse(s)
  if (!Number.isNaN(iso) && /^\d{4}-/.test(s)) return new Date(iso).toISOString()
  const m = s.match(/^(\d{1,2})\/(\w{3,})\/(\d{2,4})(?:\s+(\d{1,2}):(\d{2})\s*(AM|PM)?)?/i)
  if (m) {
    const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
    const pt = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
    const mon = m[2].slice(0, 3).toLowerCase()
    const idx = Math.max(months.indexOf(mon), pt.indexOf(mon))
    const month = /^\d+$/.test(m[2]) ? Number(m[2]) - 1 : idx
    let h = Number(m[4] ?? 12)
    if (m[6]?.toUpperCase() === 'PM' && h < 12) h += 12
    if (m[6]?.toUpperCase() === 'AM' && h === 12) h = 0
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])
    if (month >= 0) return new Date(Date.UTC(y, month, Number(m[1]), h, Number(m[5] ?? 0))).toISOString()
  }
  const br = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (br) return new Date(Date.UTC(Number(br[3]), Number(br[2]) - 1, Number(br[1]), 12)).toISOString()
  return Number.isNaN(iso) ? undefined : new Date(iso).toISOString()
}

const toNumber = (v?: string) => {
  const n = Number(v?.replace(',', '.'))
  return v && Number.isFinite(n) ? n : undefined
}

export function parseCsv(text: string): CsvResult {
  const parsed = Papa.parse<string[]>(text.trim(), { skipEmptyLines: true })
  const [header, ...rows] = parsed.data
  if (!header) return { issues: [], errors: ['Arquivo vazio'], missing: [] }
  const h = header.map(c => c.trim().toLowerCase())
  const idx = (field: keyof typeof COLUMNS) => h.flatMap((c, i) => (COLUMNS[field].includes(c) ? [i] : []))
  const required: (keyof typeof COLUMNS)[] = ['key', 'type', 'status', 'created']
  const missing = required.filter(f => idx(f).length === 0)
  if (missing.length) return { issues: [], errors: [], missing }

  const get = (row: string[], f: keyof typeof COLUMNS) => idx(f).map(i => row[i]?.trim()).find(Boolean)
  const errors: string[] = []
  const issues: RawIssue[] = []
  rows.forEach((row, n) => {
    const key = get(row, 'key')
    const created = parseDate(get(row, 'created'))
    if (!key || !created) {
      errors.push(`Linha ${n + 2}: sem chave ou data de criação`)
      return
    }
    issues.push({
      key,
      type: get(row, 'type') ?? '',
      title: get(row, 'title') ?? '',
      status: get(row, 'status') ?? '',
      priority: get(row, 'priority') ?? 'Medium',
      created,
      resolved: parseDate(get(row, 'resolved')),
      parentKey: get(row, 'parentKey'),
      epicKey: get(row, 'epicKey'),
      labels: idx('labels').map(i => row[i]?.trim()).filter(Boolean),
      testSince: parseDate(get(row, 'testSince')),
      components: idx('components').map(i => row[i]?.trim()).filter(Boolean),
      testDays: toNumber(get(row, 'testDays')),
      sprint: get(row, 'sprint'),
      release: get(row, 'release'),
    })
  })
  return { issues, errors, missing: [] }
}
