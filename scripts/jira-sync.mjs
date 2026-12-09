#!/usr/bin/env node
/**
 * Baixa issues do Jira Cloud pela API e gera jira-export.json para importar no Quality Lens.
 * Roda na sua máquina: o token nunca vai para o navegador nem para servidor de terceiros.
 *
 * .env (ou variáveis de ambiente):
 *   JIRA_BASE_URL=https://sua-empresa.atlassian.net
 *   JIRA_EMAIL=voce@empresa.com
 *   JIRA_API_TOKEN=...        (https://id.atlassian.com/manage-profile/security/api-tokens)
 *   JIRA_JQL=project in (GIR, ORQ) AND updated >= -365d
 *   JIRA_EPIC_FIELD=customfield_10014   (opcional, Jira com "Epic Link" clássico)
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

const { JIRA_BASE_URL, JIRA_EMAIL, JIRA_API_TOKEN, JIRA_JQL, JIRA_EPIC_FIELD } = process.env
if (!JIRA_BASE_URL || !JIRA_EMAIL || !JIRA_API_TOKEN || !JIRA_JQL) {
  console.error('Faltam variáveis: JIRA_BASE_URL, JIRA_EMAIL, JIRA_API_TOKEN, JIRA_JQL. Veja .env.example.')
  process.exit(1)
}

const auth = 'Basic ' + Buffer.from(`${JIRA_EMAIL}:${JIRA_API_TOKEN}`).toString('base64')
const fields = ['summary', 'issuetype', 'status', 'priority', 'created', 'resolutiondate', 'parent', 'labels', JIRA_EPIC_FIELD].filter(Boolean)
const TEST_STATUSES = /teste|test|qa|homolog/i

async function jira(path, body) {
  const res = await fetch(new URL(path, JIRA_BASE_URL), {
    method: 'POST',
    headers: { Authorization: auth, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Jira respondeu ${res.status}: ${(await res.text()).slice(0, 300)}`)
  return res.json()
}

/** Última vez que a issue entrou num status de teste (para o alerta de fila parada). */
function testSince(changelog) {
  const hits = (changelog?.histories ?? [])
    .flatMap(h => h.items.filter(i => i.field === 'status' && TEST_STATUSES.test(i.toString ?? '')).map(() => h.created))
  return hits.sort().at(-1)
}

const out = []
let nextPageToken
do {
  const page = await jira('/rest/api/3/search/jql', { jql: JIRA_JQL, fields, expand: 'changelog', maxResults: 100, nextPageToken })
  for (const it of page.issues) {
    const f = it.fields
    const parent = f.parent
    const parentIsEpic = parent?.fields?.issuetype?.name?.toLowerCase() === 'epic'
    out.push({
      key: it.key,
      type: f.issuetype?.name ?? '',
      title: f.summary ?? '',
      status: f.status?.name ?? '',
      priority: f.priority?.name ?? 'Medium',
      created: f.created,
      resolved: f.resolutiondate ?? undefined,
      parentKey: parent && !parentIsEpic ? parent.key : undefined,
      epicKey: parentIsEpic ? parent.key : (JIRA_EPIC_FIELD && f[JIRA_EPIC_FIELD]) || undefined,
      labels: f.labels ?? [],
      testSince: testSince(it.changelog),
    })
  }
  process.stdout.write(`\r${out.length} issues…`)
  nextPageToken = page.nextPageToken
} while (nextPageToken)

writeFileSync('jira-export.json', JSON.stringify(out))
console.log(`\nPronto: jira-export.json com ${out.length} issues. Importe em Configuração → Importar.`)
