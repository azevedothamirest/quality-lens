import { request, requireEnv, testMatcher, timeInTest } from './common.mjs'

/**
 * Trello — cada quadro vira um time; cada cartão vira um item.
 *   TRELLO_KEY=...      (https://trello.com/power-ups/admin → sua chave de API)
 *   TRELLO_TOKEN=...    (gerado a partir da chave, só leitura)
 *   TRELLO_BOARDS=idDoQuadro:GIR,outroId:ORQ   (id do quadro : prefixo do time)
 *
 * Como o Trello não tem "tipo" nem "prioridade", eles vêm das etiquetas do cartão:
 *   - etiqueta "bug" → bug externo; "bug interno" → bug interno; sem etiqueta de bug → entrega
 *   - "crítica", "alta", "média", "baixa" → prioridade
 *   - etiquetas começando com "comp:" → componente (ex.: comp:Busca)
 *   - etiquetas começando com "épico:" → épico (ex.: épico:Novo cadastro)
 * A coluna (lista) do cartão é o status.
 */
export const name = 'Trello'
export const required = ['TRELLO_KEY', 'TRELLO_TOKEN', 'TRELLO_BOARDS']

const PRIORITY = { 'crítica': 'Highest', critica: 'Highest', urgente: 'Highest', alta: 'High', 'média': 'Medium', media: 'Medium', baixa: 'Low' }

/** O id do Trello guarda o momento da criação nos primeiros 8 caracteres (segundos, em hexadecimal). */
export const createdFromId = id => new Date(parseInt(id.slice(0, 8), 16) * 1000).toISOString()

export function parseBoards(value) {
  return value.split(',').map(s => s.trim()).filter(Boolean).map(pair => {
    const [id, prefix] = pair.split(':').map(x => x.trim())
    if (!id || !prefix) throw new Error(`Trello: use "idDoQuadro:PREFIXO" em TRELLO_BOARDS (recebi "${pair}")`)
    return { id, prefix: prefix.toUpperCase() }
  })
}

/** Converte um cartão para o formato do Quality Lens. Exportada para teste. */
export function mapCard(card, { prefix, lists, actions = [], isTest = testMatcher(), doneLists, now } = {}) {
  const labels = (card.labels ?? []).map(l => (l.name ?? '').trim()).filter(Boolean)
  const lower = labels.map(l => l.toLowerCase())
  const type = lower.includes('bug interno') || lower.includes('bug-interno') ? 'Bug interno' : lower.includes('bug') ? 'Bug' : 'Tarefa'
  const priority = lower.map(l => PRIORITY[l]).find(Boolean) ?? 'Medium'
  const listName = lists.get(card.idList) ?? ''
  const moves = actions
    .filter(a => a.data?.card?.id === card.id && a.data?.listAfter)
    .map(a => ({ at: a.date, to: a.data.listAfter.name }))
  const t = timeInTest(moves, isTest, now)
  const isDone = card.closed || doneLists?.has(card.idList)
  // Momento em que entrou na coluna atual, se for de concluído; senão a última atividade.
  const lastMove = moves.filter(m => m.to === listName).map(m => m.at).sort().at(-1)
  return {
    key: `${prefix}-${card.idShort}`,
    type,
    title: card.name,
    status: card.closed ? 'Concluído' : listName,
    priority,
    created: createdFromId(card.id),
    resolved: isDone ? lastMove ?? card.dateLastActivity : undefined,
    labels: lower.filter(l => l.startsWith('bug')),
    components: labels.filter(l => /^comp:/i.test(l)).map(l => l.slice(5).trim()),
    epicKey: labels.find(l => /^[ée]pico:/i.test(l))?.replace(/^[ée]pico:/i, '').trim(),
    testSince: t.testSince,
    testDays: t.testDays,
    sprint: labels.find(l => /^sprint:/i.test(l))?.slice(7).trim(),
    release: labels.find(l => /^vers[ãa]o:/i.test(l))?.replace(/^vers[ãa]o:/i, '').trim(),
  }
}

export async function fetchIssues(env, log) {
  requireEnv(env, required, name)
  const auth = `key=${encodeURIComponent(env.TRELLO_KEY)}&token=${encodeURIComponent(env.TRELLO_TOKEN)}`
  const api = path => `https://api.trello.com/1${path}${path.includes('?') ? '&' : '?'}${auth}`
  const isTest = testMatcher(env)
  const doneNames = (env.TRELLO_DONE_LISTS ?? 'concluído,concluido,done,feito,entregue').split(',').map(s => s.trim().toLowerCase())
  const out = []
  for (const board of parseBoards(env.TRELLO_BOARDS)) {
    const listArr = await request(api(`/boards/${board.id}/lists?filter=all&fields=name`))
    const lists = new Map(listArr.map(l => [l.id, l.name]))
    const doneLists = new Set(listArr.filter(l => doneNames.includes(l.name.trim().toLowerCase())).map(l => l.id))
    const cards = await request(api(`/boards/${board.id}/cards/all?fields=name,idList,labels,dateLastActivity,idShort,closed`))
    // Movimentações entre listas, para tempo em teste e data de conclusão (paginado de 1000 em 1000).
    const actions = []
    let before
    for (;;) {
      const page = await request(api(`/boards/${board.id}/actions?filter=updateCard:idList&limit=1000${before ? `&before=${before}` : ''}`))
      actions.push(...page)
      if (page.length < 1000) break
      before = page.at(-1).id
    }
    out.push(...cards.map(card => mapCard(card, { prefix: board.prefix, lists, actions, isTest, doneLists })))
    log(`${board.prefix}: ${cards.length} cartões`)
  }
  return out
}
