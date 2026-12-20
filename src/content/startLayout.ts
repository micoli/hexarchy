import type { Axial } from '../shared/hex'

// Hex directions (see HEX_DIRECTIONS) at which each Camp starts on the ring around the map center.
export const CAMP_CORNERS: Record<number, readonly number[]> = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 3, 4],
  6: [0, 1, 2, 3, 4, 5],
}

// Identical around every HQ so that each Camp starts with equivalent Gisements.
export const NEAR_ORE_OFFSETS: readonly Axial[] = [
  { q: 3, r: -1 },
  { q: 2, r: 2 },
  { q: -3, r: 1 },
  { q: -2, r: -2 },
]

export const NEAR_CRYSTAL_OFFSETS: readonly Axial[] = [{ q: 0, r: -4 }]

export const START_CLEARING_RADIUS = 4
export const START_RING_RATIO = 0.3
