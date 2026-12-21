import { type Axial, hexDistance } from '../shared/hex'
import type { UnitSnapshot } from '../shared/snapshot'

// Workers already on a site are only taken when nobody else is free, so a second site does not stall the first.
export const pickBuilder = (units: readonly UnitSnapshot[], selected: readonly number[], tile: Axial) => {
  const workers = units.filter((unit) => unit.kind === 'worker')
  const chosen = workers.filter((unit) => selected.includes(unit.id))
  return (chosen.length > 0 ? chosen : workers).sort(
    (a, b) => Number(a.constructing) - Number(b.constructing) || hexDistance(a.tile, tile) - hexDistance(b.tile, tile) || a.id - b.id,
  )[0]
}
