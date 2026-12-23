import { expect, type Page, test } from '@playwright/test'
import { buildAtSite, dragSelect, SITE, startMatch } from './helpers'

const selectEveryUnit = (page: Page) => dragSelect(page, [300, 180], [1000, 700])

const fantassins = (page: Page) => page.getByRole('listitem').filter({ hasText: /Fantassin/ })

const STEP = 14

// Casting needs a click on the unit itself and the map is random: scan outward from the Caserne until the cast goes through.
const castOnAnyUnit = async (page: Page) => {
  const ability = page.getByRole('button', { name: /Image miroir/ })
  for (let ring = 0; ring <= 12; ring++) {
    for (let dy = -ring; dy <= ring; dy++) {
      for (let dx = -ring; dx <= ring; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue
        await page.keyboard.press('1')
        await page.mouse.click(SITE.x + dx * STEP, SITE.y + dy * STEP)
        if (!(await ability.textContent())?.includes('Prête')) return
      }
    }
  }
  throw new Error('Image miroir was never cast')
}

test('Image miroir adds two Illusions the owner can select, at no Population cost', async ({ page }) => {
  await startMatch(page, 'Illusionnistes')
  await buildAtSite(page, /Caserne/, 'Caserne')
  await page.getByText('Produire · Fantassin').click()

  await expect(async () => {
    await selectEveryUnit(page)
    await expect(fantassins(page)).toBeVisible({ timeout: 500 })
  }).toPass({ timeout: 60_000 })
  const population = page.getByText(/^\d+\/\d+$/).first()
  const populationBefore = await population.textContent()

  await castOnAnyUnit(page)

  await expect(async () => {
    await selectEveryUnit(page)
    await expect(fantassins(page)).toContainText('3')
  }).toPass({ timeout: 10_000 })
  await expect(population).toHaveText(populationBefore ?? '')
})
