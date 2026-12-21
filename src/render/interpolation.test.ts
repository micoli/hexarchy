import { describe, expect, it } from 'vitest'
import type { UnitSnapshot } from '../shared/snapshot'
import { unitTilePosition } from './interpolation'

const moving: UnitSnapshot = {
  id: 0,
  camp: 0,
  kind: 'worker',
  carried: 0,
  hp: 40,
  shield: 0,
  stance: 'aggressive',
  burrowed: false,
  constructing: false,
  workTile: null,
  illusion: false,
  detectedBy: [] as const,
  tile: { q: 2, r: 0 },
  next: { q: 3, r: 0 },
  progress: 2,
  duration: 4,
}

describe('unitTilePosition', () => {
  it('stays on the tile when idle', () => {
    expect(unitTilePosition({ ...moving, next: null, duration: 0 }, 0.7)).toEqual({ q: 2, r: 0, progress: 0 })
  })

  it('interpolates between ticks', () => {
    expect(unitTilePosition(moving, 0).q).toBe(2.5)
    expect(unitTilePosition(moving, 0.5).q).toBe(2.625)
  })

  it('never overshoots the destination', () => {
    expect(unitTilePosition({ ...moving, progress: 3 }, 1).q).toBe(3)
    expect(unitTilePosition({ ...moving, progress: 3 }, 5).progress).toBe(1)
  })
})
