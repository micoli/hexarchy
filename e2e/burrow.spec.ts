import { expect, test } from '@playwright/test'
import { buildAtSite, dragSelect, SITE, startMatch } from './helpers'

test('a Burrower can be produced, buried and surfaced again', async ({ page }) => {
  await startMatch(page, 'Fouisseurs')
  await buildAtSite(page, /Terrier/, 'Terrier')
  await page.getByText('Produire · Fouisseur').click()

  await expect(async () => {
    await dragSelect(page, [SITE.x - 150, SITE.y - 100], [SITE.x + 150, SITE.y + 100])
    await expect(page.getByRole('button', { name: 'Enterrer' })).toBeVisible({ timeout: 500 })
  }).toPass({ timeout: 60_000 })

  await page.getByRole('button', { name: 'Enterrer' }).click()
  await expect(page.getByRole('button', { name: 'Surgir' })).toBeVisible()
  await page.getByRole('button', { name: 'Surgir' }).click()
  await expect(page.getByRole('button', { name: 'Enterrer' })).toBeVisible()
})
