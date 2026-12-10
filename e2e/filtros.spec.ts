import { expect, test } from '@playwright/test'
import { open } from './helpers.ts'

test.describe('filtros', () => {
  test('ano primeiro, depois o recorte só daquele ano', async ({ page }) => {
    await open(page)
    await page.getByRole('tab', { name: 'Mês' }).click()
    await expect(page).toHaveURL(/periodo=2026-12/)
    await expect(page.getByLabel('Período').locator('option')).toHaveCount(12)

    await page.getByLabel('Ano', { exact: true }).selectOption('2025')
    await expect(page).toHaveURL(/periodo=2025-/)
    await page.getByRole('tab', { name: 'Ano todo' }).click()
    await expect(page).toHaveURL(/periodo=2025(&|$)/)
    await expect(page.getByLabel('Período')).toHaveCount(0)
  })

  test('isolar um time muda os números e vai para a URL', async ({ page }) => {
    await open(page)
    const total = await page.getByRole('region', { name: 'Entregas concluídas' }).locator('.kpi').innerText()
    await page.getByRole('button', { name: 'Girassol' }).click()
    await expect(page).toHaveURL(/times=GIR/)
    await expect(page.getByText(/· 1 time$/)).toBeVisible()
    await expect(page.getByRole('region', { name: 'Entregas concluídas' }).locator('.kpi')).not.toHaveText(total)
    await page.getByRole('button', { name: 'Todas' }).click()
    await expect(page).not.toHaveURL(/times=/)
  })

  test('link compartilhado abre com o mesmo período e times', async ({ page }) => {
    await open(page, 'teams?periodo=2026-Q3&times=LAV,ORQ')
    await expect(page.getByLabel('Período')).toHaveValue('2026-Q3')
    await expect(page.getByRole('button', { name: 'Lavanda' })).toHaveClass(/on/)
    await expect(page.getByRole('button', { name: 'Girassol' })).not.toHaveClass(/on/)
  })
})
