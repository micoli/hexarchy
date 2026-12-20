import { describe, expect, it } from 'vitest'
import { terrainIndex } from '../content/terrains'
import { hexDistance, hexNeighbors } from '../shared/hex'
import { type HexMap, offsetToAxial, tileIndex } from '../shared/hexMap'
import { findPath, nearestPassableTiles } from './pathfinding'

const REGOLITH = terrainIndex('regolith')
const WATER = terrainIndex('water')
const RUBBLE = terrainIndex('rubble')

const flatMap = (width = 12, height = 12): HexMap => ({ width, height, terrains: new Uint8Array(width * height).fill(REGOLITH) })

const paint = (map: HexMap, terrain: number, cells: [number, number][]) => {
  for (const [col, row] of cells) map.terrains[row * map.width + col] = terrain
}

describe('findPath', () => {
  it('walks the hex distance on open ground, one neighbor at a time', () => {
    const map = flatMap()
    const start = offsetToAxial(1, 1)
    const goal = offsetToAxial(9, 8)
    const path = findPath(map, start, goal)
    expect(path).toHaveLength(hexDistance(start, goal))
    expect(path.at(-1)).toEqual(goal)
    let previous = start
    for (const step of path) {
      expect(hexDistance(previous, step)).toBe(1)
      previous = step
    }
  })

  it('goes around water', () => {
    const map = flatMap()
    paint(map, WATER, [
      [5, 0],
      [5, 1],
      [5, 2],
      [5, 3],
      [5, 4],
      [5, 5],
      [5, 6],
      [5, 7],
    ])
    const path = findPath(map, offsetToAxial(2, 4), offsetToAxial(8, 4))
    expect(path.at(-1)).toEqual(offsetToAxial(8, 4))
    for (const step of path) expect(map.terrains[tileIndex(map, step)]).not.toBe(WATER)
    expect(path.length).toBeGreaterThan(6)
  })

  it('prefers a longer cheap route over a short expensive one', () => {
    const map = flatMap(12, 5)
    paint(map, RUBBLE, [
      [5, 2],
      [6, 2],
      [4, 2],
      [7, 2],
    ])
    const path = findPath(map, offsetToAxial(2, 2), offsetToAxial(9, 2))
    expect(path.some((step) => map.terrains[tileIndex(map, step)] === RUBBLE)).toBe(false)
  })

  it('ends on the closest reachable tile when the goal is walled off', () => {
    const map = flatMap()
    const goal = offsetToAxial(6, 6)
    paint(
      map,
      WATER,
      hexNeighbors(goal).map((n) => [n.q + (n.r - (n.r & 1)) / 2, n.r] as [number, number]),
    )
    const path = findPath(map, offsetToAxial(1, 1), goal)
    expect(path.length).toBeGreaterThan(0)
    expect(hexDistance(path.at(-1)!, goal)).toBe(2)
  })

  it('respects the blocked predicate', () => {
    const map = flatMap(5, 1)
    const blocked = tileIndex(map, offsetToAxial(2, 0))
    const path = findPath(map, offsetToAxial(0, 0), offsetToAxial(4, 0), (index) => index === blocked)
    expect(path.map((step) => tileIndex(map, step))).not.toContain(blocked)
    expect(hexDistance(path.at(-1)!, offsetToAxial(4, 0))).toBe(3)
  })

  it('returns nothing when already at the goal and is deterministic', () => {
    const map = flatMap()
    expect(findPath(map, offsetToAxial(3, 3), offsetToAxial(3, 3))).toEqual([])
    const a = findPath(map, offsetToAxial(0, 0), offsetToAxial(11, 11))
    expect(findPath(map, offsetToAxial(0, 0), offsetToAxial(11, 11))).toEqual(a)
  })
})

describe('nearestPassableTiles', () => {
  it('returns distinct passable tiles by growing distance', () => {
    const map = flatMap()
    const center = offsetToAxial(6, 6)
    paint(map, WATER, [[6, 5]])
    const tiles = nearestPassableTiles(map, center, 7)
    expect(new Set(tiles.map((tile) => `${tile.q},${tile.r}`)).size).toBe(7)
    expect(tiles[0]).toEqual(center)
    for (const tile of tiles) expect(map.terrains[tileIndex(map, tile)]).toBe(REGOLITH)
  })
})
