import { load, save, STORAGE_KEYS } from '../../state'

/** Segundos por slide quando "passar sozinho" é ligado na própria apresentação. */
export const AUTO_SECONDS = 15

export type SlideId = 'cover' | 'numbers' | 'trend' | 'ranking' | 'radar' | 'fix' | 'test' | 'heat'

export const SLIDES: { id: SlideId; label: string }[] = [
  { id: 'cover', label: 'Capa' },
  { id: 'numbers', label: 'Os números do período' },
  { id: 'trend', label: 'Últimos 12 meses' },
  { id: 'ranking', label: 'Classificação dos times' },
  { id: 'radar', label: 'No radar' },
  { id: 'fix', label: 'Tempo de correção' },
  { id: 'test', label: 'Tempo em teste' },
  { id: 'heat', label: 'Onde o produto é mais frágil' },
]

export interface PresentConfig {
  title: string
  periodId: string
  teams: string[]
  slides: SlideId[]
  /** 0 = só avança manualmente */
  autoSeconds: number
}

type Saved = Pick<PresentConfig, 'title' | 'slides' | 'autoSeconds'>

/** Última escolha de título, slides e tempo (período e times vêm do filtro atual). */
export const loadSavedConfig = () => load<Partial<Saved>>(STORAGE_KEYS.presentation, () => ({}))

export const saveConfig = ({ title, slides, autoSeconds }: PresentConfig) => save(STORAGE_KEYS.presentation, { title, slides, autoSeconds } satisfies Saved)

/** Liga/desliga um item numa lista. */
export const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter(x => x !== v) : [...list, v])
