import { BUILDINGS, type BuildingId } from '../content/buildings'
import type { Axial } from '../shared/hex'
import { tileIndex } from '../shared/hexMap'
import type { RejectReason } from '../shared/orders'
import { initialCombatState } from './combat'
import { assignGoal } from './movement'
import { isPassable } from './pathfinding'
import { findUnit, isInInfluence, reject, type World } from './world'

export const placementIssue = (world: World, camp: number, kind: BuildingId, tile: Axial): RejectReason | null => {
  const def = BUILDINGS[kind]
  const index = tileIndex(world.map, tile)
  const campState = world.camps[camp]!
  if (!def.buildable || index < 0 || !isPassable(world.map, index)) return 'invalid'
  if (def.faction !== null && def.faction !== campState.factionId) return 'invalid'
  if (def.tier > campState.tier) return 'tier-locked'
  if (world.obstacles.has(index) || world.reserved.has(index)) return 'tile-occupied'
  if (!isInInfluence(world, camp, tile)) return 'out-of-influence'
  if (campState.ore < def.ore || campState.crystal < def.crystal) return 'insufficient-resources'
  return null
}

export const addBuilding = (world: World, camp: number, kind: BuildingId, tile: Axial, complete: boolean) => {
  const building = {
    id: world.nextBuildingId++,
    camp,
    kind,
    tile,
    progress: complete ? BUILDINGS[kind].buildTicks : 0,
    complete,
    queue: [],
    produceProgress: 0,
    rally: null,
    hp: BUILDINGS[kind].hp,
    shield: BUILDINGS[kind].shield,
    ...initialCombatState,
  }
  world.buildings.push(building)
  world.obstacles.add(tileIndex(world.map, tile))
  return building
}

export const applyBuild = (world: World, unitId: number, kind: BuildingId, tile: Axial) => {
  const unit = findUnit(world, unitId)
  if (unit?.kind !== 'worker') return reject(world, 'invalid')
  const issue = placementIssue(world, unit.camp, kind, tile)
  if (issue) return reject(world, issue)
  const def = BUILDINGS[kind]
  const camp = world.camps[unit.camp]!
  camp.ore -= def.ore
  camp.crystal -= def.crystal
  const building = addBuilding(world, unit.camp, kind, tile, false)
  unit.task = { kind: 'build', buildingId: building.id, wait: 0 }
  assignGoal(world, unit, tile)
}
