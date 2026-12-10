import { test } from '@playwright/test'
import { expectAccessible, open } from './helpers.ts'

/** Cada tela passa pela verificação WCAG 2.1 AA (contraste, rótulos, papéis, foco). */
const SCREENS = ['overview', 'trend', 'start', 'cycles', 'benchmark', 'bugs', 'teams', 'flow', 'deliveries', 'report', 'compare', 'settings']

for (const screen of SCREENS) {
  test(`acessibilidade: ${screen}`, async ({ page }) => {
    await open(page, `${screen}?periodo=2026`)
    await expectAccessible(page)
  })
}

test('acessibilidade: tema claro', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Alternar tema' }).click()
  await expectAccessible(page)
})

test('acessibilidade: popup aberto', async ({ page }) => {
  await open(page, 'settings')
  await page.getByRole('button', { name: 'Como conectar' }).first().click()
  await expectAccessible(page)
})
