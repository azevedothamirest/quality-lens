import { expect, test } from '@playwright/test'
import { open } from './helpers.ts'

test.describe('navegação', () => {
  test('tópicos abrem a primeira sub-aba e mudam a URL', async ({ page }) => {
    await open(page)
    const topics = page.getByRole('navigation', { name: 'Tópicos' })
    await topics.getByRole('button', { name: 'Qualidade' }).click()
    await expect(page).toHaveURL(/#benchmark/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Alertas')

    await page.getByRole('tab', { name: 'Times' }).click()
    await expect(page).toHaveURL(/#teams/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Times')

    await topics.getByRole('button', { name: 'Entregas' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fluxo')
  })

  test('link antigo abre a tela certa e voltar do navegador funciona', async ({ page }) => {
    await open(page, 'bugs?periodo=2026')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ocorrências')
    await page.getByRole('navigation', { name: 'Tópicos' }).getByRole('button', { name: 'Painel' }).click()
    await expect(page).toHaveURL(/#overview/)
    await page.goBack()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ocorrências')
  })

  test('engrenagem abre os Ajustes com as sub-abas', async ({ page }) => {
    await open(page)
    await page.getByRole('button', { name: 'Ajustes' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ajustes')
    await page.getByRole('tab', { name: 'Metas e times' }).click()
    await expect(page.getByRole('button', { name: 'Salvar configuração' })).toBeVisible()
  })
})

test('telas novas: tendência, primeiros passos e sprints', async ({ page }) => {
  await open(page, 'trend?periodo=2026')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tendência')
  await expect(page.getByText(/Nesse ritmo|Dentro da meta|Fora da meta|Poucos meses/).first()).toBeVisible()

  await page.getByRole('tab', { name: 'Primeiros passos' }).click()
  await page.getByRole('button', { name: 'Marcar passo 1 como visto' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Desmarcar passo 1' })).toBeVisible()

  await open(page, 'cycles?periodo=2026')
  await expect(page.getByRole('cell', { name: /^Sprint 26\./ }).first()).toBeVisible()
  await page.getByRole('tab', { name: 'Versões', exact: true }).click()
  await expect(page.getByRole('cell', { name: /^v26\./ }).first()).toBeVisible()
})
