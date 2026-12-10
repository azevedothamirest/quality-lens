import { expect, test } from '@playwright/test'
import { open } from './helpers.ts'

const exportFile = {
  source: 'trello',
  generatedAt: '2026-06-01T00:00:00Z',
  issues: [
    { key: 'ABC-1', type: 'Tarefa', title: 'Tela de login', status: 'Concluído', priority: 'High', created: '2026-05-01T00:00:00Z', resolved: '2026-05-08T00:00:00Z' },
    { key: 'ABC-2', type: 'Bug', title: 'Erro ao salvar', status: 'Concluído', priority: 'Highest', created: '2026-05-10T00:00:00Z', resolved: '2026-05-12T00:00:00Z' },
  ],
}

test.describe('dados', () => {
  test('importa o arquivo do npm run sync e mostra a origem', async ({ page }) => {
    await open(page, 'settings')
    await page.locator('input[type=file]').setInputFiles({ name: 'quality-lens-export.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(exportFile)) })
    await expect(page.getByText('2 itens importados de Trello.')).toBeVisible()
    await expect(page.locator('.demo-tag')).toHaveCount(0)
    await expect(page.locator('.int-tile', { hasText: 'Trello' }).getByText(/em uso/)).toBeVisible()
  })

  test('arquivo inválido explica o problema e mantém os dados', async ({ page }) => {
    await open(page, 'settings')
    await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{quebrado') })
    await expect(page.getByText(/Arquivo inválido/)).toBeVisible()
    await expect(page.locator('.demo-tag')).toBeVisible()
  })
})

test('dados reais: aviso no topo e "Apagar meus dados" limpa tudo', async ({ page }) => {
  await open(page, 'settings')
  await page.locator('input[type=file]').setInputFiles({ name: 'quality-lens-export.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(exportFile)) })
  await expect(page.getByText('dados reais, não compartilhe')).toBeVisible()

  page.once('dialog', d => d.accept())
  await page.getByRole('button', { name: 'Apagar meus dados' }).click()
  await expect(page.getByText('Tudo apagado.')).toBeVisible()
  await expect(page.getByText('dados reais, não compartilhe')).toHaveCount(0)
  await expect(page.locator('.demo-tag')).toBeVisible()
  const kept = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('quality-lens:') && k !== 'quality-lens:theme'))
  await page.reload()
  await expect(page.locator('.demo-tag')).toBeVisible()
  expect(kept.filter(k => k !== 'quality-lens:data' && k !== 'quality-lens:settings')).toEqual([])
})

test('apagar: cancelar a confirmação mantém os dados', async ({ page }) => {
  await open(page, 'settings')
  await page.locator('input[type=file]').setInputFiles({ name: 'quality-lens-export.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(exportFile)) })
  page.once('dialog', d => d.dismiss())
  await page.getByRole('button', { name: 'Apagar meus dados' }).click()
  await expect(page.getByText('dados reais, não compartilhe')).toBeVisible()
})
