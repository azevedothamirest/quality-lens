import { basicAuth, request, requireEnv, testMatcher, timeInTest } from './common.mjs'

/**
 * Azure DevOps (Boards) — usa a API REST com token de acesso pessoal (PAT, só leitura em Work Items).
 *   AZURE_ORG=sua-organizacao                (https://dev.azure.com/sua-organizacao)
 *   AZURE_PROJECT=NomeDoProjeto
 *   AZURE_PAT=...
 *   AZURE_TEAMS=Projeto\Time Girassol:GIR,Projeto\Time Orquídea:ORQ   (caminho de área : prefixo)
 *   AZURE_WIQL=...      (opcional; padrão: itens alterados no último ano)
 *   AZURE_HISTORY=true  (opcional; busca o histórico de cada item para calcular tempo em teste — mais lento)
 *
 * O time vem do caminho de área (Area Path); o componente, do último nível dele.
 * Prioridade: em bugs usa a Severidade (1 - Critical…), nos demais a Priority (1 a 4).
 */
export const name = 'Azure DevOps'
export const required = ['AZURE_ORG', 'AZURE_PROJECT', 'AZURE_PAT']

const FIELDS = [
  'System.Id', 'System.WorkItemType', 'System.Title', 'System.State', 'System.CreatedDate', 'System.Tags', 'System.AreaPath', 'System.IterationPath',
  'System.Parent', 'Microsoft.VSTS.Common.ClosedDate', 'Microsoft.VSTS.Common.ResolvedDate', 'Microsoft.VSTS.Common.Priority',
  'Microsoft.VSTS.Common.Severity', 'Microsoft.VSTS.Common.StateChangeDate',
]
const PRIORITY = { 1: 'Highest', 2: 'High', 3: 'Medium', 4: 'Low' }
const DONE = /^(done|closed|resolved|concluído|concluido|fechado|removed)$/i

export function parseTeams(value) {
  if (!value) return []
  return value.split(',').map(s => s.trim()).filter(Boolean).map(pair => {
    const i = pair.lastIndexOf(':')
    if (i < 1) throw new Error(`Azure: use "Caminho\\De\\Área:PREFIXO" em AZURE_TEAMS (recebi "${pair}")`)
    return { area: pair.slice(0, i).trim().toLowerCase(), prefix: pair.slice(i + 1).trim().toUpperCase() }
  })
}

/** Time do item: o caminho de área mais específico que bate; sem configuração, usa o 2º nível do caminho. */
export function prefixFor(areaPath, teams) {
  const a = areaPath.toLowerCase()
  const match = teams.filter(t => a === t.area || a.startsWith(t.area + '\\')).sort((x, y) => y.area.length - x.area.length)[0]
  if (match) return match.prefix
  const level = areaPath.split('\\')[1] ?? areaPath.split('\\')[0]
  return level.normalize('NFD').replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() || 'AZ'
}

/** Converte um work item para o formato do Quality Lens. Exportada para teste. */
export function mapWorkItem(wi, { teams = [], parents = new Map(), moves = [], isTest = testMatcher(), now } = {}) {
  const f = wi.fields
  const type = f['System.WorkItemType'] ?? ''
  const prefix = prefixFor(f['System.AreaPath'] ?? '', teams)
  const sev = Number(String(f['Microsoft.VSTS.Common.Severity'] ?? '').match(/^\d/)?.[0])
  const priority = PRIORITY[/bug/i.test(type) && sev ? sev : f['Microsoft.VSTS.Common.Priority']] ?? 'Medium'
  const parentId = f['System.Parent']
  const parent = parentId ? parents.get(parentId) : undefined
  const parentIsEpic = parent && /epic|feature|épico/i.test(parent.type)
  const parentKey = parent ? `${prefixFor(parent.area, teams)}-${parentId}` : undefined
  const state = f['System.State'] ?? ''
  const done = DONE.test(state)
  const t = timeInTest(moves, isTest, now)
  const area = (f['System.AreaPath'] ?? '').split('\\')
  return {
    key: `${prefix}-${wi.id}`,
    type,
    title: f['System.Title'] ?? '',
    status: state,
    priority,
    created: f['System.CreatedDate'],
    resolved: done ? f['Microsoft.VSTS.Common.ClosedDate'] ?? f['Microsoft.VSTS.Common.ResolvedDate'] ?? f['Microsoft.VSTS.Common.StateChangeDate'] : undefined,
    parentKey: parentIsEpic ? undefined : parentKey,
    epicKey: parentIsEpic ? parentKey : undefined,
    labels: (f['System.Tags'] ?? '').split(';').map(s => s.trim()).filter(Boolean),
    components: area.length > 2 ? [area.at(-1)] : [],
    testSince: t.testSince,
    testDays: t.testDays,
    sprint: (f['System.IterationPath'] ?? '').split('\\').length > 1 ? f['System.IterationPath'].split('\\').at(-1) : undefined,
  }
}

export async function fetchIssues(env, log) {
  requireEnv(env, required, name)
  const base = `https://dev.azure.com/${encodeURIComponent(env.AZURE_ORG)}/${encodeURIComponent(env.AZURE_PROJECT)}/_apis`
  const headers = { Authorization: basicAuth('', env.AZURE_PAT), 'Content-Type': 'application/json', Accept: 'application/json' }
  const teams = parseTeams(env.AZURE_TEAMS)
  const isTest = testMatcher(env)
  const wiql = env.AZURE_WIQL ?? "SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject] = @project AND [System.ChangedDate] >= @Today - 365 AND [System.WorkItemType] NOT IN ('Epic', 'Feature') ORDER BY [System.Id]"

  const { workItems } = await request(`${base}/wit/wiql?api-version=7.1`, { method: 'POST', headers, body: JSON.stringify({ query: wiql }) })
  const ids = workItems.map(w => w.id)
  log(`${ids.length} itens encontrados`)

  const batch = async list => {
    const out = []
    for (let i = 0; i < list.length; i += 200) {
      const page = await request(`${base}/wit/workitemsbatch?api-version=7.1`, {
        method: 'POST', headers, body: JSON.stringify({ ids: list.slice(i, i + 200), fields: FIELDS }),
      })
      out.push(...page.value)
      log(`${Math.min(i + 200, list.length)} de ${list.length}…`)
    }
    return out
  }
  const items = await batch(ids)

  // Pais (entregas, épicos e features) para ligar bugs à origem.
  const parentIds = [...new Set(items.map(w => w.fields['System.Parent']).filter(Boolean))]
  const parents = new Map((await batch(parentIds)).map(p => [p.id, { type: p.fields['System.WorkItemType'], area: p.fields['System.AreaPath'] ?? '' }]))

  const out = []
  for (const wi of items) {
    let moves = []
    if (env.AZURE_HISTORY === 'true') {
      const { value } = await request(`${base}/wit/workitems/${wi.id}/updates?api-version=7.1`, { headers })
      moves = value
        .filter(u => u.fields?.['System.State']?.newValue)
        .map(u => ({ at: u.fields['System.ChangedDate']?.newValue ?? u.revisedDate, to: u.fields['System.State'].newValue }))
    }
    out.push(mapWorkItem(wi, { teams, parents, moves, isTest }))
  }
  return out
}
