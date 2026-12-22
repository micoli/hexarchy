import { expect, type Page } from '@playwright/test'

export const startMatch = async (page: Page, faction: string) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Créer une partie' }).click()
  await page.getByRole('button', { name: 'Faction' }).click()
  await page.getByRole('option', { name: faction }).click()
  await page.getByRole('button', { name: 'Ajouter un Bot' }).click()
  await page.getByRole('button', { name: 'Lancer la partie' }).click()
  await expect(page.getByRole('heading', { name: 'Construire' })).toBeVisible()
}

export const dragSelect = async (page: Page, from: [number, number], to: [number, number]) => {
  await page.keyboard.press('l')
  await page.mouse.move(...from)
  await page.mouse.down()
  await page.mouse.move(...to, { steps: 5 })
  await page.mouse.up()
}

// Screen positions around the HQ; the map is random, so the first free Case in the influence zone wins.
const SITES = [
  { x: 700, y: 520 },
  { x: 580, y: 520 },
  { x: 640, y: 540 },
  { x: 760, y: 440 },
  { x: 520, y: 430 },
  { x: 640, y: 300 },
]

export let SITE = SITES[0]!

const placeBuilding = async (page: Page) => {
  const prompt = page.getByText(/Choisissez une Case libre/)
  for (const site of SITES) {
    await page.mouse.click(site.x, site.y)
    if (await prompt.isHidden()) {
      SITE = site
      return
    }
  }
  throw new Error('No free Case found to place the building')
}

// The two starting Workers stand next to the HQ at the centre of the screen.
export const buildAtSite = async (page: Page, building: RegExp, heading: string) => {
  await dragSelect(page, [665, 340], [725, 430])
  await expect(page.getByRole('listitem').filter({ hasText: 'Ouvrier' })).toBeVisible()
  await page.getByRole('button', { name: building }).click()
  await placeBuilding(page)
  await expect(async () => {
    await page.mouse.click(SITE.x, SITE.y)
    await expect(page.getByRole('heading', { name: heading })).toBeVisible({ timeout: 500 })
  }).toPass({ timeout: 90_000 })
}
