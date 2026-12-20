import { describe, expect, it } from 'vitest'
import { CELESTIAL_BODIES } from '../content/celestialBodies'
import { TERRAINS } from '../content/terrains'
import { mapCenter, tileIndex } from '../shared/hexMap'
import { hashMapTerrain } from './hash'
import { generateMap } from './mapGenerator'

const body = CELESTIAL_BODIES[0]
const generate = (seed: number) => generateMap({ seed, body, width: 40, height: 40 })

describe('generateMap', () => {
  it('produces the same map for the same seed', () => {
    const a = generate(12345)
    const b = generate(12345)
    expect(Array.from(a.terrains)).toEqual(Array.from(b.terrains))
  })

  it('produces different maps for different seeds', () => {
    const hashes = new Set([1, 2, 3, 4, 5].map((seed) => hashMapTerrain(40, 40, generate(seed).terrains)))
    expect(hashes.size).toBe(5)
  })

  it('has the requested size and only known terrains', () => {
    const map = generate(9)
    expect(map.terrains).toHaveLength(1600)
    for (const terrain of map.terrains) expect(terrain).toBeLessThan(TERRAINS.length)
  })

  it('mixes several terrains including water', () => {
    const used = new Set(generate(2024).terrains)
    expect(used.size).toBeGreaterThanOrEqual(3)
    expect(used.has(TERRAINS.findIndex((terrain) => terrain.id === 'water'))).toBe(true)
  })

  it('keeps the center walkable', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const map = generate(seed)
      const terrain = TERRAINS[map.terrains[tileIndex(map, mapCenter(map))]!]!
      expect(terrain.passable).toBe(true)
    }
  })
})
