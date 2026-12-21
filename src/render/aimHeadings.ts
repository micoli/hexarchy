import { axialToWorld } from '../shared/hex'
import type { ShotSnapshot } from '../shared/snapshot'

// Models face +Z at heading 0. A unit keeps the heading of its last shot until it moves.
export const aimHeadings = (headings: Map<number, number>, shots: readonly ShotSnapshot[]) => {
  for (const shot of shots) {
    const from = axialToWorld(shot.from)
    const to = axialToWorld(shot.to)
    if (from.x === to.x && from.z === to.z) continue
    headings.set(shot.shooter, Math.atan2(to.x - from.x, to.z - from.z))
  }
}
