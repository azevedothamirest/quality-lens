/** Utilidades compartilhadas pelos conectores. Sem dependências: roda com o Node puro. */

/** Status que contam como "em teste" para calcular tempo em teste. Ajustável por QL_TEST_STATUSES. */
export function testMatcher(env = process.env) {
  const custom = env.QL_TEST_STATUSES?.split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
  if (custom?.length) return name => custom.includes(String(name ?? '').trim().toLowerCase())
  return name => /teste|test|qa|homolog/i.test(String(name ?? ''))
}

/**
 * A partir das mudanças de status de um item, calcula quanto tempo ele ficou em teste
 * e desde quando está em teste (se ainda estiver).
 * @param {{ at: string, to: string }[]} moves
 */
export function timeInTest(moves, isTest, now = new Date().toISOString()) {
  const sorted = [...moves].sort((a, b) => a.at.localeCompare(b.at))
  let total = 0
  let enteredAt
  for (const m of sorted) {
    if (isTest(m.to)) enteredAt ??= m.at
    else if (enteredAt) {
      total += (Date.parse(m.at) - Date.parse(enteredAt)) / 86_400_000
      enteredAt = undefined
    }
  }
  if (enteredAt) total += (Date.parse(now) - Date.parse(enteredAt)) / 86_400_000
  return {
    testDays: sorted.length ? Math.round(total * 10) / 10 : undefined,
    testSince: enteredAt,
  }
}

/** fetch com erro legível e repetição simples quando a API pede para esperar (429). */
export async function request(url, init = {}, tries = 3) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, init)
    if (res.status === 429 && attempt < tries) {
      const wait = Number(res.headers.get('retry-after') ?? 2) * 1000
      await new Promise(r => setTimeout(r, wait))
      continue
    }
    if (!res.ok) {
      const body = (await res.text()).slice(0, 300)
      throw new Error(`${init.method ?? 'GET'} ${new URL(url).pathname} respondeu ${res.status}: ${body}`)
    }
    return res.json()
  }
}

export function requireEnv(env, names, provider) {
  const missing = names.filter(n => !env[n])
  if (missing.length) {
    throw new Error(`${provider}: faltam as variáveis ${missing.join(', ')}. Veja o .env.example.`)
  }
}

export const basicAuth = (user, secret) => 'Basic ' + Buffer.from(`${user}:${secret}`).toString('base64')
