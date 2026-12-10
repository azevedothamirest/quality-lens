import { expect, test } from '@playwright/test'
import { open } from './helpers.ts'

test('apresentação: configura, navega pelas setas e sai com Esc', async ({ page, isMobile }) => {
  test.skip(isMobile, 'apresentação é feita no computador')
  await open(page, 'report')
  await page.getByRole('button', { name: 'Apresentar' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Título da capa').fill('Retro do trimestre')
  await dialog.getByRole('button', { name: 'Começar' }).click()

  const counter = page.locator('.presentation header .muted')
  await expect(page.getByText('Retro do trimestre')).toBeVisible()
  await expect(counter).toHaveText(/^1 \//)
  await page.keyboard.press('ArrowRight')
  await expect(counter).toHaveText(/^2 \//)
  await page.keyboard.press('ArrowLeft')
  await expect(counter).toHaveText(/^1 \//)
  await page.keyboard.press('Escape')
  await expect(page.locator('.presentation')).toHaveCount(0)
})
