import { type Axial, axialToWorld } from '../shared/hex'
import type { ShotSnapshot, UnitSnapshot } from '../shared/snapshot'

// Models face +Z at heading 0. A unit keeps its last heading until it moves.
const turnTowards = (headings: Map<number, number>, id: number, origin: Axial, target: Axial) => {
  const from = axialToWorld(origin)
  const to = axialToWorld(target)
  if (from.x === to.x && from.z === to.z) return
  headings.set(id, Math.atan2(to.x - from.x, to.z - from.z))
}

export const aimHeadings = (headings: Map<number, number>, shots: readonly ShotSnapshot[]) => {
  for (const shot of shots) turnTowards(headings, shot.shooter, shot.from, shot.to)
}

export const workHeadings = (headings: Map<number, number>, units: readonly UnitSnapshot[]) => {
  for (const unit of units) if (unit.workTile) turnTowards(headings, unit.id, unit.tile, unit.workTile)
}
