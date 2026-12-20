import { describe, expect, it } from 'vitest'
import { axialToWorld, hexDistance, hexNeighbors, worldToAxial } from './hex'
import { type HexMap, offsetToAxial, tileAt, tileIndex } from './hexMap'

describe('hex maths', () => {
  it('has six neighbors at distance 1', () => {
    const neighbors = hexNeighbors({ q: 3, r: -2 })
    expect(neighbors).toHaveLength(6)
    for (const neighbor of neighbors) expect(hexDistance(neighbor, { q: 3, r: -2 })).toBe(1)
  })

  it('round-trips axial and world coordinates', () => {
    for (const tile of [
      { q: 0, r: 0 },
      { q: 5, r: -3 },
      { q: -4, r: 7 },
    ]) {
      const { x, z } = axialToWorld(tile)
      expect(worldToAxial(x, z)).toEqual(tile)
    }
  })

  it('maps offset cells to indices and back', () => {
    const map: HexMap = { width: 7, height: 6, terrains: new Uint8Array(42) }
    for (let index = 0; index < 42; index++) expect(tileIndex(map, tileAt(map, index))).toBe(index)
    expect(tileIndex(map, offsetToAxial(-1, 2))).toBe(-1)
    expect(tileIndex(map, offsetToAxial(7, 2))).toBe(-1)
    expect(tileIndex(map, offsetToAxial(0, 6))).toBe(-1)
  })
})
