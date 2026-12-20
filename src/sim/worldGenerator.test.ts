import { describe, expect, it } from 'vitest'
import { CELESTIAL_BODIES } from '../content/celestialBodies'
import { MATCH_PRESETS } from '../content/matchPresets'
import { TERRAINS } from '../content/terrains'
import { hexDistance } from '../shared/hex'
import { mapCenter, tileIndex } from '../shared/hexMap'
import { generateWorld, mapSizeFor } from './worldGenerator'

const body = CELESTIAL_BODIES[0]
const generate = (campCount: number, seed = 7, duration: 5 | 10 | 20 | 40 = 20) => generateWorld({ seed, body, campCount, duration })

describe('generateWorld', () => {
  it('is reproducible for a Seed', () => {
    const a = generate(4)
    const b = generate(4)
    expect(Array.from(a.map.terrains)).toEqual(Array.from(b.map.terrains))
    expect(a.deposits).toEqual(b.deposits)
    expect(a.starts).toEqual(b.starts)
  })

  it.each([2, 3, 4, 5, 6])('places %i Camps at the same distance from the center, on walkable ground', (campCount) => {
    const { map, starts } = generate(campCount)
    expect(starts).toHaveLength(campCount)
    const center = mapCenter(map)
    expect(new Set(starts.map((start) => hexDistance(start, center))).size).toBe(1)
    for (const start of starts) expect(TERRAINS[map.terrains[tileIndex(map, start)]!]!.passable).toBe(true)
  })

  it.each([2, 3, 4, 5, 6])('gives every one of %i Camps the same Gisements around its HQ', (campCount) => {
    const { starts, deposits } = generate(campCount)
    const around = starts.map((start) =>
      deposits
        .filter((deposit) => hexDistance(deposit.tile, start) <= 4)
        .map((deposit) => `${deposit.resource}:${deposit.amount}:${deposit.tile.q - start.q},${deposit.tile.r - start.r}`)
        .sort(),
    )
    expect(around[0]!.length).toBeGreaterThan(0)
    for (const own of around) expect(own).toEqual(around[0])
  })

  it('puts each Gisement on its own walkable tile', () => {
    const { map, deposits, starts } = generate(6, 11)
    const keys = deposits.map((deposit) => tileIndex(map, deposit.tile))
    expect(new Set(keys).size).toBe(keys.length)
    for (const deposit of deposits) {
      expect(TERRAINS[map.terrains[tileIndex(map, deposit.tile)]!]!.passable).toBe(true)
      expect(deposit.amount).toBeGreaterThan(0)
      for (const start of starts) expect(hexDistance(deposit.tile, start)).toBeGreaterThan(0)
    }
    expect(deposits.some((deposit) => deposit.resource === 'crystal')).toBe(true)
  })

  it('scales the map with the number of Camps and the Durée de partie', () => {
    expect(mapSizeFor(2, 20)).toBe(40)
    expect(mapSizeFor(6, 40)).toBe(70)
    expect(mapSizeFor(2, 5)).toBeLessThan(mapSizeFor(2, 20))
    expect(generate(2, 1, 5).map.width).toBe(mapSizeFor(2, 5))
  })

  it('makes short games richer', () => {
    const richest = (duration: 5 | 40) => Math.max(...generate(2, 3, duration).deposits.map((deposit) => deposit.amount))
    expect(MATCH_PRESETS[5].depositRichness).toBeGreaterThan(MATCH_PRESETS[40].depositRichness)
    expect(richest(5)).toBeGreaterThan(richest(40))
  })
})
