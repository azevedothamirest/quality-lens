import { expect, test } from '@playwright/test'
import { open } from './helpers.ts'

test.describe('popups', () => {
  test('metas do time: abre, Esc fecha, salvar grava', async ({ page }) => {
    await open(page, 'settings')
    await page.getByRole('tab', { name: 'Metas e times' }).click()
    await page.getByRole('button', { name: 'Metas' }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    await page.getByRole('button', { name: 'Metas' }).first().click()
    await dialog.getByPlaceholder('geral: 20').fill('35')
    await dialog.getByRole('button', { name: 'Salvar metas' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByText('metas próprias')).toBeVisible()
  })

  test('guia de integração mostra o comando de cada ferramenta', async ({ page }) => {
    await open(page, 'settings')
    for (const [tool, cmd] of [['Jira', 'sync:jira'], ['Trello', 'sync:trello'], ['Azure DevOps', 'sync:azure']]) {
      await page.locator('.int-tile', { hasText: tool }).getByRole('button', { name: 'Como conectar' }).click()
      const dialog = page.getByRole('dialog')
      await expect(dialog.getByText(`npm run ${cmd}`)).toBeVisible()
      await dialog.getByRole('button', { name: 'Fechar', exact: true }).click()
      await expect(dialog).toBeHidden()
    }
  })
})
