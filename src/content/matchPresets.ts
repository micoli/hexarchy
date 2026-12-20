export type MatchDuration = 5 | 10 | 20 | 40

export interface MatchPreset {
  duration: MatchDuration
  startingOre: number
  startingCrystal: number
  startingWorkers: number
  startingTier: 1 | 2 | 3
  depositRichness: number
  mapScale: number
}

export const MATCH_PRESETS: Record<MatchDuration, MatchPreset> = {
  5: { duration: 5, startingOre: 800, startingCrystal: 100, startingWorkers: 3, startingTier: 2, depositRichness: 1.5, mapScale: 0.75 },
  10: { duration: 10, startingOre: 500, startingCrystal: 50, startingWorkers: 3, startingTier: 2, depositRichness: 1.25, mapScale: 0.9 },
  20: { duration: 20, startingOre: 350, startingCrystal: 0, startingWorkers: 3, startingTier: 1, depositRichness: 1, mapScale: 1 },
  40: { duration: 40, startingOre: 250, startingCrystal: 0, startingWorkers: 3, startingTier: 1, depositRichness: 1, mapScale: 1 },
}

export const DEFAULT_DURATION: MatchDuration = 10

export const MIN_CAMPS = 2
export const MAX_CAMPS = 6

// Side of the square map for a 2 Camp game, growing to 70 for 6 Camps.
export const BASE_MAP_SIZE_BY_CAMPS: Record<number, number> = { 2: 40, 3: 47, 4: 55, 5: 62, 6: 70 }

export const isMatchDuration = (value: number): value is MatchDuration => value === 5 || value === 10 || value === 20 || value === 40
