import { createContext } from 'react'
import type { Drill } from '../core/insights'
import type { Period, PeriodGroup } from '../core/period'
import type { Issue, RawIssue, Settings, Source } from '../core/types'
import type { StoredData } from './storage'
import type { View } from './url'

export interface Store {
  /** Itens classificados (sem os ignorados), de todos os times. */
  issues: Issue[]
  data: StoredData
  settings: Settings
  setSettings: (s: Settings) => void
  replaceData: (raw: RawIssue[], source: Source) => void
  /** Todos os times presentes nos dados. */
  allSquads: string[]
  /** Times selecionados no filtro (todos, se nenhum). */
  squads: string[]
  setSquads: (s: string[]) => void
  period: Period
  setPeriodId: (id: string) => void
  periodGroups: PeriodGroup[]
  view: View
  go: (v: View, drill?: Drill) => void
  /** Abre a lista certa (entregas ou ocorrências) já filtrada pelo alerta. */
  openDrill: (drill: Drill) => void
  drill: Drill | null
  clearDrill: () => void
}

export const StoreContext = createContext<Store | null>(null)
