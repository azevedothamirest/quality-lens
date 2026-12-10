import { goalsFor, isCritical } from './classify'
import { computeMetrics, median, SMALL_SAMPLE, type Metrics } from './metrics'
import { addMonths, daysBetween, monthLabel, monthOf } from './period'
import type { Issue, MonthKey, Settings } from './types'
import { fmtNumber, plural } from './text'

export type Tone = 'crit' | 'warn' | 'ok'
export type Scope = 'period' | 'history' | 'now' | 'window'

export interface InsightRow {
  squad: string
  value: string
  note?: string
}

export interface Drill {
  squad?: string
  kind?: 'internalBug' | 'externalBug' | 'delivery'
  months?: MonthKey[]
  keys?: string[]
}

export interface Insight {
  rule: string
  tone: Tone
  scope: Scope
  title: string
  rows: InsightRow[]
  action?: string
  drill?: Drill
  /** Para ordenar dentro da mesma severidade. */
  magnitude: number
}

interface Ctx {
  issues: Issue[]
  squads: string[]
  months: MonthKey[]
  settings: Settings
  now: string
  name: (s: string) => string
}

const bySquad = (issues: Issue[], s: string) => issues.filter(i => i.squad === s)
const lastMonth = (ms: MonthKey[]) => ms[ms.length - 1]
const p = (v: number, d = 0) => `${fmtNumber(v, d)}%`

/** Meses com dados, ordenados, para uma squad. */
function historyMonths(issues: Issue[]): MonthKey[] {
  return [...new Set(issues.map(monthOf))].sort()
}

/** Sequência mais longa de meses consecutivos que satisfazem `ok`; buracos e meses sem entrega quebram. */
function longestStreak(issues: Issue[], test: (m: Metrics) => boolean, upTo?: MonthKey) {
  const months = historyMonths(issues).filter(m => !upTo || m <= upTo)
  let best = { len: 0, end: '' }
  let cur = 0
  let prev = ''
  const lastWithDelivery = [...months].reverse().find(m => computeMetrics(issues, [m]).delivered > 0)
  for (const m of months) {
    const met = computeMetrics(issues, [m])
    const ok = met.delivered > 0 && test(met)
    const contiguous = prev !== '' && addMonths(prev, 1) === m
    cur = ok ? (contiguous && cur > 0 ? cur + 1 : 1) : 0
    if (cur > best.len) best = { len: cur, end: m }
    prev = m
  }
  return { ...best, ongoing: best.end === lastWithDelivery }
}

type Rule = (c: Ctx) => Insight[]

const rules: Rule[] = [
  // 🔴 Rejeição acima da meta por ≥3 meses seguidos (histórico completo)
  c => c.squads.flatMap(s => {
    const st = longestStreak(bySquad(c.issues, s), m => m.rejection! > goalsFor(c.settings, s).rejection)
    if (st.len < 3) return []
    return [{
      rule: 'streak-rejection', tone: 'crit', scope: 'history', magnitude: st.len,
      title: 'Retrabalho acima da meta há vários meses',
      rows: [{ squad: c.name(s), value: plural(st.len, 'mês', 'meses'), note: `até ${monthLabel(st.end)}${st.ongoing ? ' · em curso' : ''}` }],
      action: 'Revise critérios de aceite e testes antes do QA. Se quase todos estouram, a meta pode estar desalinhada.',
      drill: { squad: s, kind: 'internalBug' },
    }]
  }),
  // 🔴 Bugs externos críticos no período
  c => c.squads.flatMap(s => {
    const crit = bySquad(c.issues, s).filter(i => i.kind === 'externalBug' && isCritical(i.priority) && c.months.includes(monthOf(i)) && i.stage !== 'cancelled')
    if (!crit.length) return []
    return [{
      rule: 'critical-bugs', tone: 'crit', scope: 'period', magnitude: crit.length,
      title: 'Bug grave chegou ao cliente',
      rows: [{ squad: c.name(s), value: String(crit.length), note: crit.slice(0, 3).map(i => i.key).join(', ') }],
      action: 'Faça um pós-mortem curto e adicione um teste de regressão para cada um.',
      drill: { squad: s, kind: 'externalBug', months: c.months, keys: crit.map(i => i.key) },
    }]
  }),
  // 🔴 Épico concentrando bugs
  c => {
    const bugs = c.issues.filter(i => i.kind !== 'delivery' && i.kind !== 'ignored' && c.months.includes(monthOf(i)) && i.epicKey)
    const counts = new Map<string, Issue[]>()
    bugs.forEach(b => counts.set(b.epicKey!, [...(counts.get(b.epicKey!) ?? []), b]))
    return [...counts].filter(([, l]) => l.length >= 3 && l.length / bugs.length >= 0.3).map(([epic, l]) => ({
      rule: 'epic-hotspot', tone: 'crit' as Tone, scope: 'period' as Scope, magnitude: l.length,
      title: `O épico ${epic} reúne ${p((l.length / bugs.length) * 100)} dos bugs`,
      rows: [{ squad: c.name(l[0].squad), value: plural(l.length, 'bug'), note: epic }],
      action: 'Vale um olhar de arquitetura/refino nesse épico antes das próximas entregas.',
      drill: { keys: l.map(i => i.key) },
    }))
  },
  // 🔴 Entregas paradas em teste (fila atual)
  c => c.squads.flatMap(s => {
    const stuck = bySquad(c.issues, s).filter(i => i.kind === 'delivery' && i.stage === 'test' && i.testSince && daysBetween(i.testSince, c.now) > goalsFor(c.settings, s).agingDays)
    if (!stuck.length) return []
    const oldest = Math.max(...stuck.map(i => daysBetween(i.testSince!, c.now)))
    return [{
      rule: 'test-aging', tone: 'crit', scope: 'now', magnitude: oldest,
      title: `Entregas esperando teste há mais de ${plural(c.settings.goals.agingDays, 'dia')}`,
      rows: [{ squad: c.name(s), value: `${stuck.length}`, note: `mais antiga: ${plural(Math.round(oldest), 'dia')}` }],
      action: 'Fila de teste travada: verifique ambiente, massa de dados ou dependência de outro time.',
      drill: { squad: s, kind: 'delivery', keys: stuck.map(i => i.key) },
    }]
  }),
  // ⚠️ Variação de bugs externos vs mês anterior (só filtro mensal, base real nos dois)
  c => {
    if (c.months.length !== 1) return []
    const m = c.months[0]
    return c.squads.flatMap(s => {
      const is = bySquad(c.issues, s)
      const now = computeMetrics(is, [m])
      const before = computeMetrics(is, [addMonths(m, -1)])
      if (now.delivered < SMALL_SAMPLE || before.delivered < SMALL_SAMPLE) return []
      const delta = now.externalRate! - before.externalRate!
      if (Math.abs(delta) < 1) return []
      const rel = before.externalRate! >= 10 ? ` (${delta > 0 ? '+' : ''}${Math.round((delta / before.externalRate!) * 100)}%)` : ''
      return [{
        rule: 'bug-variation', tone: delta > 0 ? 'warn' : 'ok', scope: 'period', magnitude: Math.abs(delta),
        title: delta > 0 ? 'Mais bugs escapando que no mês passado' : 'Menos bugs escapando que no mês passado',
        rows: [{ squad: c.name(s), value: `${delta > 0 ? '+' : ''}${fmtNumber(delta, 1)} p.p.${rel}`, note: `${p(before.externalRate!, 1)} → ${p(now.externalRate!, 1)}` }],
        drill: { squad: s, kind: 'externalBug', months: c.months },
      }]
    })
  },
  // ⚠️ Tendência anual de bugs (regressão linear simples sobre a taxa mensal)
  c => {
    if (c.months.length < 6) return []
    const pts = c.months.map((m, x) => ({ x, y: computeMetrics(c.issues.filter(i => c.squads.includes(i.squad)), [m]).externalRate })).filter(pt => pt.y !== null) as { x: number; y: number }[]
    if (pts.length < 4) return []
    const mx = pts.reduce((a, q) => a + q.x, 0) / pts.length
    const my = pts.reduce((a, q) => a + q.y, 0) / pts.length
    const slope = pts.reduce((a, q) => a + (q.x - mx) * (q.y - my), 0) / pts.reduce((a, q) => a + (q.x - mx) ** 2, 0)
    if (Math.abs(slope) < 0.5) return []
    return [{
      rule: 'year-trend', tone: slope > 0 ? 'warn' : 'ok', scope: 'period', magnitude: Math.abs(slope),
      title: slope > 0 ? 'Bugs em produção crescendo mês a mês' : 'Bugs em produção caindo mês a mês',
      rows: [{ squad: 'Organização', value: `${slope > 0 ? '+' : ''}${fmtNumber(slope, 1)} p.p./mês` }],
    }]
  },
  // ⚠️ Rejeição muito acima da mediana
  c => {
    const ms = c.squads.map(s => ({ s, m: computeMetrics(bySquad(c.issues, s), c.months) })).filter(x => x.m.rejection !== null && !x.m.smallSample)
    const med = median(ms.map(x => x.m.rejection!))
    if (med === null || ms.length < 3) return []
    return ms.filter(x => x.m.rejection! >= med * 2 && x.m.rejection! - med >= 10).map(x => ({
      rule: 'above-median', tone: 'warn' as Tone, scope: 'period' as Scope, magnitude: x.m.rejection! - med,
      title: 'Retrabalho muito acima dos outros times',
      rows: [{ squad: c.name(x.s), value: p(x.m.rejection!), note: `mediana ${p(med)}` }],
      drill: { squad: x.s, kind: 'internalBug' as const, months: c.months },
    }))
  },
  // ⚠️ Uma squad concentra os bugs
  c => {
    const bugs = c.issues.filter(i => (i.kind === 'internalBug' || i.kind === 'externalBug') && c.months.includes(monthOf(i)) && c.squads.includes(i.squad))
    if (bugs.length < 5 || c.squads.length < 2) return []
    return c.squads.flatMap(s => {
      const n = bugs.filter(b => b.squad === s).length
      const share = n / bugs.length
      return share >= 0.4 ? [{
        rule: 'bug-concentration', tone: 'warn' as Tone, scope: 'period' as Scope, magnitude: share,
        title: `${c.name(s)} recebe ${p(share * 100)} dos bugs`,
        rows: [{ squad: c.name(s), value: `${n} de ${bugs.length}` }],
        action: 'Compare com o volume de entregas: se for proporcional, é carga; se não, é processo.',
        drill: { squad: s, months: c.months },
      }] : []
    })
  },
  // ⚠️ Bugs sem rastreio de origem
  c => {
    const bugs = c.issues.filter(i => (i.kind === 'internalBug' || i.kind === 'externalBug') && c.months.includes(monthOf(i)) && c.squads.includes(i.squad))
    const orphans = bugs.filter(b => !b.parentKey && !b.epicKey)
    if (bugs.length < 5 || orphans.length / bugs.length < 0.3) return []
    return [{
      rule: 'untracked', tone: 'warn', scope: 'period', magnitude: orphans.length / bugs.length,
      title: `${p((orphans.length / bugs.length) * 100)} dos bugs sem origem registrada`,
      rows: [{ squad: 'Organização', value: `${orphans.length} de ${bugs.length}` }],
      action: 'Preencha o item pai ou o épico nos bugs: sem isso não dá para saber de onde vêm.',
      drill: { keys: orphans.map(b => b.key) },
    }]
  },
  // ⚠️ 1º ciclo de QA bem abaixo da média
  c => {
    const ms = c.squads.map(s => ({ s, m: computeMetrics(bySquad(c.issues, s), c.months) })).filter(x => x.m.firstPass !== null && !x.m.smallSample)
    if (ms.length < 2) return []
    const avg = ms.reduce((a, x) => a + x.m.firstPass!, 0) / ms.length
    return ms.filter(x => avg - x.m.firstPass! >= 15).map(x => ({
      rule: 'first-pass', tone: 'warn' as Tone, scope: 'period' as Scope, magnitude: avg - x.m.firstPass!,
      title: 'Entregas voltando do teste mais que a média',
      rows: [{ squad: c.name(x.s), value: p(x.m.firstPass!), note: `média ${p(avg)}` }],
      action: 'Entregas voltando do QA: experimente uma demonstração rápida do dev para o QA antes de mover para teste.',
      drill: { squad: x.s, kind: 'internalBug' as const, months: c.months },
    }))
  },
  // ✅ Melhor score da janela de 6 meses
  c => {
    const end = lastMonth(c.months)
    return c.squads.flatMap(s => {
      const is = bySquad(c.issues, s)
      const cur = computeMetrics(is, c.months)
      if (cur.score === null || cur.delivered < SMALL_SAMPLE) return []
      const prev = Array.from({ length: 5 }, (_, k) => computeMetrics(is, [addMonths(end, -(k + 1))]).score).filter((x): x is number => x !== null)
      if (prev.length < 2 || cur.score <= Math.max(...prev)) return []
      return [{
        rule: 'best-score', tone: 'ok', scope: 'window', magnitude: cur.score,
        title: 'Nota mais alta do semestre',
        rows: [{ squad: c.name(s), value: String(cur.score), note: `anterior máx. ${Math.max(...prev)}` }],
      }]
    })
  },
  // ✅ Meta de bugs externos cumprida por ≥3 meses seguidos
  c => c.squads.flatMap(s => {
    const st = longestStreak(bySquad(c.issues, s), m => m.externalRate! <= goalsFor(c.settings, s).external, lastMonth(c.months))
    if (st.len < 3 || !st.ongoing) return []
    return [{
      rule: 'goal-streak', tone: 'ok', scope: 'window', magnitude: st.len,
      title: 'Meta de bugs em produção batida em sequência',
      rows: [{ squad: c.name(s), value: plural(st.len, 'mês', 'meses'), note: `até ${monthLabel(st.end)}` }],
    }]
  }),
  // ✅ Zero bugs críticos com base real
  c => c.squads.flatMap(s => {
    const m = computeMetrics(bySquad(c.issues, s), c.months)
    if (m.delivered < SMALL_SAMPLE || m.criticalExternal > 0) return []
    return [{
      rule: 'zero-critical', tone: 'ok', scope: 'period', magnitude: m.delivered,
      title: 'Nenhum bug grave em produção',
      rows: [{ squad: c.name(s), value: plural(m.delivered, 'entrega') }],
    }]
  }),
]

const TONE_ORDER: Record<Tone, number> = { crit: 0, warn: 1, ok: 2 }

/** Mesma regra disparando em várias squads vira um card só ("acontece em 3 de 3 squads"). */
function consolidate(list: Insight[], totalSquads: number): Insight[] {
  const groups = new Map<string, Insight[]>()
  for (const i of list) {
    const k = `${i.rule}|${i.tone}|${i.title}`
    groups.set(k, [...(groups.get(k) ?? []), i])
  }
  return [...groups.values()].map(g => {
    if (g.length === 1) return g[0]
    const rows = g.flatMap(i => i.rows)
    return {
      ...g[0],
      title: `${g[0].title} · ${g.length} de ${plural(totalSquads, 'time')}`,
      rows,
      magnitude: Math.max(...g.map(i => i.magnitude)) + g.length * 100,
      drill: g[0].drill ? { ...g[0].drill, squad: undefined, keys: g.flatMap(i => i.drill?.keys ?? []) || undefined } : undefined,
    }
  })
}

export function generateInsights(
  issues: Issue[],
  squads: string[],
  months: MonthKey[],
  settings: Settings,
  opts: { now?: string; includeNow?: boolean } = {},
): Insight[] {
  const ctx: Ctx = {
    issues,
    squads,
    months,
    settings,
    now: opts.now ?? new Date().toISOString(),
    name: s => settings.squads[s] ?? s,
  }
  let out = rules.flatMap(r => r(ctx))
  if (opts.includeNow === false) out = out.filter(i => i.scope !== 'now')
  return consolidate(out, squads.length).sort((a, b) => TONE_ORDER[a.tone] - TONE_ORDER[b.tone] || b.magnitude - a.magnitude)
}

export const SCOPE_LABEL: Record<Scope, string> = {
  period: 'período',
  history: 'histórico completo',
  now: 'fila atual',
  window: 'janela de 6 meses',
}
