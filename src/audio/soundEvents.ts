import type { Snapshot } from '../shared/snapshot'
import type { SoundId } from './sounds'

// The sounds a Tick deserves, from what changed between two Instantanés. Only what the player can see or own is audible.
export const soundEventsBetween = (previous: Snapshot | null, next: Snapshot, camp: number | null): SoundId[] => {
  if (!previous || next.tick <= previous.tick) return []
  const sounds = new Set<SoundId>()
  if (next.shots.length > 0) sounds.add('shot')
  if (next.shots.some((shot) => shot.indirect) || next.blasts.some((blast) => blast.kind === 'damage')) sounds.add('explosion')
  const alive = new Set([...next.units.map((unit) => `u${unit.id}`), ...next.buildings.map((building) => `b${building.id}`)])
  const lost = [...previous.units.map((unit) => `u${unit.id}`), ...previous.buildings.map((building) => `b${building.id}`)]
  if (lost.some((key) => !alive.has(key)) && next.shots.length > 0) sounds.add('explosion')
  if (camp === null) return [...sounds]
  const seen = new Set(previous.units.filter((unit) => unit.camp === camp).map((unit) => unit.id))
  const spawned = next.units.filter((unit) => unit.camp === camp && !seen.has(unit.id) && !unit.illusion)
  if (spawned.length > 0 && !next.blasts.some((blast) => blast.camp === camp)) sounds.add('produced')
  const done = (snapshot: Snapshot) => snapshot.buildings.filter((building) => building.camp === camp && building.complete).length
  if (done(next) > done(previous)) sounds.add('build')
  if (next.blasts.some((blast) => blast.camp === camp)) sounds.add('ability')
  return [...sounds]
}
