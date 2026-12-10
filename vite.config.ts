import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

// No GitHub Pages o site fica em /quality-lens/; localmente, na raiz.
export default defineConfig({
  base: process.env.GITHUB_PAGES ? '/quality-lens/' : '/',
  plugins: [react()],
  // e2e/ é do Playwright (npm run test:e2e)
  test: { exclude: [...configDefaults.exclude, 'e2e/**'] },
})
