import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

/** Abre o app numa tela, sempre do zero (sem dados salvos de outro teste). */
export async function open(page: Page, hash = 'overview?periodo=2026') {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await page.evaluate(() => localStorage.clear())
  await page.goto(`/#${hash}`, { waitUntil: 'domcontentloaded' })
  await expect(page.locator('main')).toBeVisible()
}

/** Verifica acessibilidade (WCAG 2.1 AA) da página atual. Gráficos (SVG do Recharts) ficam de fora. */
export async function expectAccessible(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .exclude('.recharts-wrapper')
    .analyze()
  const problems = result.violations.map(v => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`)
  expect(problems, problems.join('\n')).toEqual([])
}
