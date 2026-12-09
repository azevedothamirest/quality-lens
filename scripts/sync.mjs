#!/usr/bin/env node
/**
 * Sincroniza com Jira, Trello ou Azure DevOps e gera quality-lens-export.json
 * para importar em Ajustes → Integrações.
 *
 *   npm run sync -- jira
 *   npm run sync -- trello
 *   npm run sync -- azure
 *
 * Credenciais ficam no .env (veja .env.example) e nunca saem da sua máquina.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import * as azure from './providers/azure.mjs'
import * as jira from './providers/jira.mjs'
import * as trello from './providers/trello.mjs'

const PROVIDERS = { jira, trello, azure }

if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

const id = (process.argv[2] ?? process.env.QL_SOURCE ?? '').toLowerCase()
const provider = PROVIDERS[id]
if (!provider) {
  console.error(`Escolha a origem: npm run sync -- ${Object.keys(PROVIDERS).join(' | ')}`)
  process.exit(1)
}

try {
  console.log(`Sincronizando com ${provider.name}…`)
  const issues = await provider.fetchIssues(process.env, msg => process.stdout.write(`\r  ${msg}          `))
  const file = process.env.QL_OUTPUT ?? 'quality-lens-export.json'
  writeFileSync(file, JSON.stringify({ source: id, generatedAt: new Date().toISOString(), issues }))
  console.log(`\nPronto: ${file} com ${issues.length} itens. Importe em Ajustes → Integrações.`)
} catch (err) {
  console.error(`\nNão deu certo: ${err.message}`)
  process.exit(1)
}
