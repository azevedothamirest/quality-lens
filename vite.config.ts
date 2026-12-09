import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// No GitHub Pages o site fica em /quality-lens/; localmente, na raiz.
export default defineConfig({
  base: process.env.GITHUB_PAGES ? '/quality-lens/' : '/',
  plugins: [react()],
})
