import type { RawIssue } from './types'

/** PRNG determinístico (mulberry32): a demo é sempre igual, o que facilita testes e prints. */
function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const FEATURES = [
  'Cadastro por convite', 'Entrada com biometria', 'Envio de foto de perfil', 'Modo escuro', 'Busca com filtros',
  'Notificações no celular', 'Painel do gestor', 'Exportar planilha', 'Agenda de eventos', 'Conversa em tempo real',
  'Tela de boas-vindas', 'Comentários em posts', 'Aviso automático de status', 'Preferências de idioma', 'Galeria de imagens',
]
const BUGS = [
  'Texto cortado no card', 'Botão some no mobile', 'Demora excessiva ao salvar', 'Data no fuso errado', 'Mensagem de erro vaga',
  'Duplicidade no envio', 'Filtro ignora acentos', 'Tela quebra em celular pequeno', 'Sessão expira cedo', 'Imagem não carrega no Safari',
]

interface Profile { prefix: string; perMonth: number; internal: number; external: number; drift: number }

/**
 * Gera 14 meses de dados fictícios para 3 squads com perfis diferentes:
 * uma estável e boa, uma melhorando, uma piorando — para que os insights tenham o que contar.
 */
export function demoIssues(today = new Date()): RawIssue[] {
  const r = rng(42)
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]
  const profiles: Profile[] = [
    { prefix: 'GIR', perMonth: 14, internal: 0.15, external: 0.06, drift: 0 },
    { prefix: 'ORQ', perMonth: 9, internal: 0.45, external: 0.18, drift: -0.025 },
    { prefix: 'LAV', perMonth: 6, internal: 0.12, external: 0.05, drift: 0.02 },
  ]
  const out: RawIssue[] = []
  const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1))
  const iso = (d: Date) => d.toISOString()

  for (const p of profiles) {
    let n = 100
    const epics = Array.from({ length: 4 }, (_, k) => `${p.prefix}-${10 + k}`)
    for (let back = 13; back >= 0; back--) {
      const monthStart = new Date(end)
      monthStart.setUTCMonth(end.getUTCMonth() - back)
      const t = 13 - back
      const iRate = Math.max(0.03, p.internal + p.drift * t)
      const eRate = Math.max(0.01, p.external + p.drift * 0.5 * t)
      const count = Math.round(p.perMonth * (0.75 + r() * 0.5))
      for (let k = 0; k < count; k++) {
        const key = `${p.prefix}-${n++}`
        const created = new Date(monthStart.getTime() + r() * 25 * 86_400_000)
        const isCurrent = back === 0
        const roll = r()
        const status = isCurrent
          ? roll < 0.35 ? 'Concluído' : roll < 0.6 ? 'Em Teste' : roll < 0.85 ? 'Em Desenvolvimento' : 'A fazer'
          : roll < 0.93 ? 'Done' : roll < 0.97 ? 'Em Teste' : 'Cancelado'
        const resolved = status === 'Done' || status === 'Concluído'
          ? new Date(created.getTime() + (2 + r() * 12) * 86_400_000)
          : undefined
        if (resolved && resolved > today) resolved.setTime(today.getTime() - 86_400_000)
        const epic = r() < 0.85 ? pick(epics) : undefined
        out.push({
          key, type: r() < 0.7 ? 'Story' : 'Task', title: pick(FEATURES), status,
          priority: pick(['High', 'Medium', 'Medium', 'Low']),
          created: iso(created), resolved: resolved && iso(resolved), epicKey: epic,
          testSince: status === 'Em Teste' ? iso(new Date(today.getTime() - r() * 15 * 86_400_000)) : undefined,
        })
        // bugs internos (encontrados pelo QA antes de entregar)
        let bugs = 0
        while (r() < iRate && bugs < 3) {
          bugs++
          out.push({
            key: `${p.prefix}-${n++}`, type: 'Sub-bug', title: pick(BUGS), status: 'Done', priority: pick(['High', 'Medium', 'Low']),
            created: iso(created), resolved: iso(resolved ?? created), parentKey: key, epicKey: epic,
          })
        }
        // bugs externos (escaparam para produção)
        if (resolved && r() < eRate) {
          const found = new Date(Math.min(resolved.getTime() + (3 + r() * 20) * 86_400_000, today.getTime()))
          out.push({
            key: `${p.prefix}-${n++}`, type: 'Bug', title: pick(BUGS), status: r() < 0.8 ? 'Done' : 'Em Desenvolvimento',
            priority: pick(['Highest', 'High', 'Medium', 'Medium', 'Low']),
            created: iso(found), resolved: iso(found), parentKey: r() < 0.75 ? key : undefined, epicKey: r() < 0.75 ? epic : undefined,
          })
        }
      }
    }
  }
  return out
}
