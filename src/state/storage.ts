import { defaultSettings } from '../core/classify'
import type { RawIssue, Settings, Source } from '../core/types'

/** Tudo o que o Quality Lens guarda fica no localStorage, sob estas chaves. */
export const STORAGE_KEYS = {
  data: 'quality-lens:data',
  settings: 'quality-lens:settings',
  theme: 'quality-lens:theme',
  presentation: 'quality-lens:presentation',
} as const

export interface StoredData {
  raw: RawIssue[]
  source: Source
  importedAt: string
}

/** Lê um JSON salvo; se não existir ou estiver corrompido, usa o padrão. */
export function load<T>(key: string, fallback: () => T): T {
  try {
    const v = localStorage.getItem(key)
    return v ? (JSON.parse(v) as T) : fallback()
  } catch {
    return fallback()
  }
}

export function save(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

/** Mescla configurações salvas com os padrões, para que campos novos não quebrem dados antigos. */
export function mergeSettings(s: Partial<Settings>): Settings {
  return {
    squads: s.squads ?? defaultSettings.squads,
    goals: { ...defaultSettings.goals, ...s.goals },
    teamGoals: s.teamGoals ?? {},
    milestones: s.milestones ?? [],
    rules: { ...defaultSettings.rules, ...s.rules, stages: { ...defaultSettings.rules.stages, ...s.rules?.stages } },
  }
}

export const loadSettings = () => mergeSettings(load<Partial<Settings>>(STORAGE_KEYS.settings, () => ({})))

/** Apaga tudo o que o app guardou neste navegador, menos a preferência de tema. */
export function erase() {
  for (const k of Object.keys(localStorage)) {
    if (k.startsWith('quality-lens:') && k !== STORAGE_KEYS.theme) localStorage.removeItem(k)
  }
}
