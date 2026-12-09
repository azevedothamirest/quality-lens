// Estado global do app: dados, ajustes, filtros e navegação.
export type { Store } from './context'
export { useScoped, useStore } from './hooks'
export { load, save, STORAGE_KEYS, type StoredData } from './storage'
export { StoreProvider } from './StoreProvider'
export { buildHash, parseHash, VIEWS, type View } from './url'
export { useTheme } from './useTheme'
