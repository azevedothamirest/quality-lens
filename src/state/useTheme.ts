import { useEffect, useState } from 'react'
import { STORAGE_KEYS } from './storage'

export type Theme = 'dark' | 'light'

/** Tema claro/escuro: lembra a escolha; na primeira visita segue o sistema. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    (localStorage.getItem(STORAGE_KEYS.theme) as Theme | null) ?? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'))
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(STORAGE_KEYS.theme, theme)
  }, [theme])
  return { theme, toggle: () => setTheme(t => (t === 'dark' ? 'light' : 'dark')) }
}
