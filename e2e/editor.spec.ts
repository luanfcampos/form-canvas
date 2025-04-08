import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('edits, validates, saves, reloads and transfers a form', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Novo em branco' }).click()
  await page.getByRole('button', { name: 'Substituir', exact: true }).click()
  await page.getByRole('button', { name: 'Adicionar Texto curto' }).click()
  await page.getByLabel('Rótulo').fill('Nome')
  await page.getByLabel('Obrigatório').check()
  await page.getByRole('button', { name: 'Adicionar E-mail' }).click()
  await page.getByLabel('Obrigatório').check()
  await page.getByRole('button', { name: 'Mover E-mail para cima' }).click()
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await page.getByRole('button', { name: 'Refazer' }).click()
  await page.getByRole('button', { name: 'Prévia', exact: true }).click()
  await page.getByRole('button', { name: 'Testar envio' }).click()
  await expect(page.getByText('Revise os campos abaixo.')).toBeVisible()
  await page.getByLabel('Nome *').fill('Pessoa Fictícia')
  await page.getByLabel('E-mail *').fill('ficticio@example.test')
  await page.getByRole('button', { name: 'Testar envio' }).click()
  await expect(page.getByText('Teste concluído. Nenhuma resposta foi enviada.')).toBeVisible()
  await expect(page.getByText('Salvo neste navegador')).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar JSON' }).click()
  const exported = await download
  await page.reload()
  await page.getByRole('button', { name: 'Prévia', exact: true }).click()
  await expect(page.getByLabel('Nome *')).toHaveValue('')
  await page.locator('input[type=file]').setInputFiles(await exported.path())
  await page.getByRole('button', { name: 'Substituir', exact: true }).click()
  await page.getByRole('button', { name: 'Desfazer' }).click()
})

test('has no detectable accessibility violations in editor, preview and dialog', async ({ page }) => {
  await page.goto('/')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: 'Prévia', exact: true }).click()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: 'Novo em branco' }).click()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

for (const width of [180, 360, 768, 1440]) {
  test(`keeps controls within the viewport at ${width} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    if (width < 768) await page.getByRole('button', { name: 'Campos', exact: true }).click()
    await page.getByRole('button', { name: 'Adicionar E-mail' }).click()
    await page.getByRole('button', { name: 'Desfazer' }).click()
    await page.getByRole('button', { name: 'Prévia', exact: true }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
}

test('supports editing a definition with one hundred fields', async ({ page }) => {
  const fields = Array.from({ length: 100 }, (_, index) => ({ id: `field-${index}`, type: 'shortText', label: `Campo ${index + 1}`, description: '', required: false, placeholder: '', minLength: null, maxLength: null }))
  const form = { schemaVersion: 1, id: 'form', title: 'Formulário extenso', description: '', submitLabel: 'Enviar', fields }
  await page.goto('/')
  await page.locator('input[type=file]').setInputFiles({ name: 'form.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(form)) })
  await page.getByRole('button', { name: 'Substituir', exact: true }).click()
  await expect(page.locator('main li')).toHaveCount(100)
  await page.getByRole('button', { name: 'Campo 100', exact: true }).click()
  await page.getByLabel('Rótulo').fill('Último campo')
  await expect(page.getByRole('button', { name: 'Último campo', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Mover Último campo para cima' }).click()
  await expect(page.locator('main li').nth(98)).toContainText('Último campo')
})
