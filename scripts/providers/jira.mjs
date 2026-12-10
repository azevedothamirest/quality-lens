import { basicAuth, request, requireEnv, testMatcher, timeInTest } from './common.mjs'

/**
 * Jira Cloud — usa a API REST v3 com token de API.
 *   JIRA_BASE_URL=https://sua-empresa.atlassian.net
 *   JIRA_EMAIL=voce@empresa.com
 *   JIRA_API_TOKEN=...   (https://id.atlassian.com/manage-profile/security/api-tokens)
 *   JIRA_JQL=project in (GIR, ORQ) AND updated >= -365d
 *   JIRA_EPIC_FIELD=customfield_10014   (opcional: Jira com "Epic Link" clássico)
 */
export const name = 'Jira'
export const required = ['JIRA_BASE_URL', 'JIRA_EMAIL', 'JIRA_API_TOKEN', 'JIRA_JQL']

/** Converte uma issue da API para o formato do Quality Lens. Exportada para teste. */
export function mapIssue(it, { epicField, sprintField = 'customfield_10020', isTest, now } = {}) {
  const f = it.fields
  const parent = f.parent
  const parentIsEpic = /epic|épico/i.test(parent?.fields?.issuetype?.name ?? '')
  const moves = (it.changelog?.histories ?? []).flatMap(h =>
    h.items.filter(i => i.field === 'status').map(i => ({ at: h.created, to: i.toString ?? '' })))
  const t = timeInTest(moves, isTest ?? testMatcher(), now)
  return {
    key: it.key,
    type: f.issuetype?.name ?? '',
    title: f.summary ?? '',
    status: f.status?.name ?? '',
    priority: f.priority?.name ?? 'Medium',
    created: f.created,
    resolved: f.resolutiondate ?? undefined,
    parentKey: parent && !parentIsEpic ? parent.key : undefined,
    epicKey: parentIsEpic ? parent.key : (epicField && f[epicField]) || undefined,
    labels: f.labels ?? [],
    components: (f.components ?? []).map(c => c.name),
    testSince: t.testSince,
    testDays: t.testDays,
    sprint: sprintName(f[sprintField]),
    release: (f.fixVersions ?? []).map(v => v.name).at(-1),
  }
}

/** O campo de sprint do Jira é uma lista; vale a última sprint em que o item esteve. */
function sprintName(v) {
  return Array.isArray(v) && v.length ? v.at(-1).name : undefined
}

export async function fetchIssues(env, log) {
  requireEnv(env, required, name)
  const headers = { Authorization: basicAuth(env.JIRA_EMAIL, env.JIRA_API_TOKEN), Accept: 'application/json', 'Content-Type': 'application/json' }
  const fields = ['summary', 'issuetype', 'status', 'priority', 'created', 'resolutiondate', 'parent', 'labels', 'components', 'fixVersions', env.JIRA_SPRINT_FIELD || 'customfield_10020', env.JIRA_EPIC_FIELD].filter(Boolean)
  const isTest = testMatcher(env)
  const out = []
  let nextPageToken
  do {
    const page = await request(new URL('/rest/api/3/search/jql', env.JIRA_BASE_URL), {
      method: 'POST',
      headers,
      body: JSON.stringify({ jql: env.JIRA_JQL, fields, expand: 'changelog', maxResults: 100, nextPageToken }),
    })
    out.push(...page.issues.map(it => mapIssue(it, { epicField: env.JIRA_EPIC_FIELD, sprintField: env.JIRA_SPRINT_FIELD || undefined, isTest })))
    log(`${out.length} itens…`)
    nextPageToken = page.nextPageToken
  } while (nextPageToken)
  return out
}
