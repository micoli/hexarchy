import { BUILDINGS } from '../content/buildings'
import { TERRAINS } from '../content/terrains'
import { UNITS } from '../content/units'
import type { Axial } from '../shared/hex'
import { tileIndex } from '../shared/hexMap'
import type { CampVision, World } from './world'

export const createVision = (tileCount: number): CampVision => ({ visible: new Uint8Array(tileCount), explored: new Uint8Array(tileCount) })

const reveal = (world: World, vision: CampVision, tile: Axial, baseRange: number) => {
  const index = tileIndex(world.map, tile)
  if (index < 0) return
  const range = Math.max(1, baseRange + TERRAINS[world.map.terrains[index]!]!.visionModifier)
  for (let dq = -range; dq <= range; dq++) {
    for (let dr = Math.max(-range, -dq - range); dr <= Math.min(range, -dq + range); dr++) {
      const seen = tileIndex(world.map, { q: tile.q + dq, r: tile.r + dr })
      if (seen < 0) continue
      vision.visible[seen] = 1
      vision.explored[seen] = 1
    }
  }
}

export const updateVision = (world: World) => {
  for (const camp of world.camps) world.vision[camp.id]!.visible.fill(0)
  for (const unit of world.units) reveal(world, world.vision[unit.camp]!, unit.tile, UNITS[unit.kind].vision)
  for (const building of world.buildings) reveal(world, world.vision[building.camp]!, building.tile, BUILDINGS[building.kind].vision)
}

export const isVisibleTo = (world: World, camp: number, tile: Axial) => {
  const index = tileIndex(world.map, tile)
  return index >= 0 && world.vision[camp]!.visible[index] === 1
}

export const isExploredBy = (world: World, camp: number, tile: Axial) => {
  const index = tileIndex(world.map, tile)
  return index >= 0 && world.vision[camp]!.explored[index] === 1
}
