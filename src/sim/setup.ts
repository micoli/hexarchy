import type { MatchPreset } from '../content/matchPresets'
import type { Axial } from '../shared/hex'
import { tileIndex } from '../shared/hexMap'
import { addBuilding } from './construction'
import { nearestPassableTiles } from './pathfinding'
import { spawnUnit } from './production'
import type { World } from './world'
import type { GeneratedWorld } from './worldGenerator'

export const createWorldState = ({ map, starts, deposits }: GeneratedWorld, preset: MatchPreset): World => {
  const world: World = {
    map,
    tick: 0,
    camps: starts.map((_, id) => ({ id, ore: preset.startingOre, crystal: preset.startingCrystal, tier: preset.startingTier })),
    units: [],
    buildings: [],
    deposits: [],
    reserved: new Map(),
    obstacles: new Set(),
    nextUnitId: 0,
    nextBuildingId: 0,
    nextDepositId: 0,
    events: [],
    actingCamp: 0,
  }

  for (const placement of deposits) {
    world.deposits.push({ id: world.nextDepositId++, ...placement })
    world.obstacles.add(tileIndex(map, placement.tile))
  }

  starts.forEach((start: Axial, camp) => {
    addBuilding(world, camp, 'hq', start, true)
    const tiles = nearestPassableTiles(
      map,
      start,
      preset.startingWorkers,
      (index) => world.obstacles.has(index) || world.reserved.has(index),
    )
    for (const tile of tiles) spawnUnit(world, camp, 'worker', tile)
  })
  return world
}
