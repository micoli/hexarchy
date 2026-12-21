import { expect, type Page, test } from '@playwright/test'

const startMatch = async (page: Page, faction: string) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Créer une partie' }).click()
  await page.getByRole('button', { name: 'Faction' }).click()
  await page.getByRole('option', { name: faction }).click()
  await page.getByRole('button', { name: 'Ajouter un Bot' }).click()
  await page.getByRole('button', { name: 'Lancer la partie' }).click()
  await expect(page.getByText('Minerai')).toBeVisible()
}

const dragSelect = async (page: Page, from: [number, number], to: [number, number]) => {
  await page.mouse.move(...from)
  await page.mouse.down()
  await page.mouse.move(...to, { steps: 5 })
  await page.mouse.up()
}

test('a Burrower can be produced, buried and surfaced again', async ({ page }) => {
  await startMatch(page, 'Fouisseurs')

  await dragSelect(page, [665, 340], [725, 430])
  await expect(page.getByRole('listitem').filter({ hasText: 'Ouvrier' })).toBeVisible()
  await page.getByRole('button', { name: /Terrier/ }).click()
  const terrier = { x: 700, y: 520 }
  await page.mouse.click(terrier.x, terrier.y)

  await expect(async () => {
    await page.mouse.click(terrier.x, terrier.y)
    await expect(page.getByRole('heading', { name: 'Terrier' })).toBeVisible({ timeout: 500 })
  }).toPass({ timeout: 60_000 })

  await page.getByText('Produire · Fouisseur').click()

  await expect(async () => {
    await dragSelect(page, [terrier.x - 150, terrier.y - 100], [terrier.x + 150, terrier.y + 100])
    await expect(page.getByRole('button', { name: 'Enterrer' })).toBeVisible({ timeout: 500 })
  }).toPass({ timeout: 60_000 })

  await page.getByRole('button', { name: 'Enterrer' }).click()
  await expect(page.getByRole('button', { name: 'Surgir' })).toBeVisible()
  await page.getByRole('button', { name: 'Surgir' }).click()
  await expect(page.getByRole('button', { name: 'Enterrer' })).toBeVisible()
})
