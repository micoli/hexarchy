import type { UnitSnapshot } from '../shared/snapshot'

export const unitTilePosition = (unit: UnitSnapshot, alpha: number): { q: number; r: number; progress: number } => {
  if (!unit.next || unit.duration === 0) return { q: unit.tile.q, r: unit.tile.r, progress: 0 }
  const progress = Math.min((unit.progress + alpha) / unit.duration, 1)
  return {
    q: unit.tile.q + (unit.next.q - unit.tile.q) * progress,
    r: unit.tile.r + (unit.next.r - unit.tile.r) * progress,
    progress,
  }
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
