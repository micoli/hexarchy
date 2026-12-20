import { BUILDINGS } from '../content/buildings'
import type { Stance } from '../content/combat'
import { RULES } from '../content/rules'
import { UNITS, type UnitId } from '../content/units'
import { type Axial, hexDistance } from '../shared/hex'
import { tileIndex } from '../shared/hexMap'
import { initialCombatState } from './combat'
import { assignGoal } from './movement'
import { isPassable, nearestPassableTiles } from './pathfinding'
import { type BuildingState, eliteCountOf, findBuilding, populationCapOf, populationOf, reject, reservationsFor, type World } from './world'

export const applyProduce = (world: World, buildingId: number, unitId: UnitId) => {
  const building = findBuilding(world, buildingId)
  if (!building) return reject(world, 'invalid')
  if (!building.complete) return reject(world, 'not-built')
  if (!BUILDINGS[building.kind].produces.includes(unitId)) return reject(world, 'invalid')
  if (building.queue.length >= RULES.productionQueueSize) return reject(world, 'queue-full')
  const def = UNITS[unitId]
  const camp = world.camps[building.camp]!
  if (def.faction !== null && def.faction !== camp.factionId) return reject(world, 'invalid')
  if (def.tier > camp.tier) return reject(world, 'tier-locked')
  if (def.elite && eliteCountOf(world, building.camp) >= RULES.eliteCap) return reject(world, 'elite-cap')
  if (populationOf(world, building.camp) + def.population > populationCapOf(world, building.camp)) return reject(world, 'population-cap')
  if (camp.ore < def.ore || camp.crystal < def.crystal) return reject(world, 'insufficient-resources')
  camp.ore -= def.ore
  camp.crystal -= def.crystal
  building.queue.push(unitId)
}

export const applyRally = (world: World, buildingId: number, tile: Axial) => {
  const building = findBuilding(world, buildingId)
  const index = tileIndex(world.map, tile)
  if (!building || BUILDINGS[building.kind].produces.length === 0 || index < 0 || !isPassable(world.map, index)) {
    return reject(world, 'invalid')
  }
  building.rally = tile
}

export const spawnUnit = (world: World, camp: number, kind: UnitId, tile: Axial) => {
  const unit = {
    id: world.nextUnitId++,
    camp,
    kind,
    tile,
    next: null,
    progress: 0,
    duration: 0,
    path: [],
    goal: null,
    waiting: 0,
    pathPending: false,
    task: { kind: 'idle' as const },
    hp: UNITS[kind].hp,
    shield: UNITS[kind].shield,
    ...initialCombatState,
    stance: 'aggressive' as Stance,
    cooldown: 0,
    order: { kind: 'none' as const },
    target: null,
    burrowed: false,
    ambushUntil: 0,
    illusionUntil: 0,
    hasteUntil: 0,
  }
  world.units.push(unit)
  reservationsFor(world, unit).set(tileIndex(world.map, tile), unit.id)
  return unit
}

const freeTileNear = (world: World, building: BuildingState, kind: UnitId) => {
  const air = UNITS[kind].layer === 'air'
  const [tile] = nearestPassableTiles(world.map, building.tile, 1, (index) =>
    air ? world.airReserved.has(index) : world.obstacles.has(index) || world.reserved.has(index),
  )
  if (!tile || hexDistance(tile, building.tile) > RULES.spawnSearchRadius) return undefined
  return tile
}

export const updateProduction = (world: World, building: BuildingState) => {
  const next = building.queue[0]
  if (!building.complete || !next) {
    building.produceProgress = 0
    return
  }
  const duration = UNITS[next].produceTicks
  building.produceProgress = Math.min(building.produceProgress + 1, duration)
  if (building.produceProgress < duration) return
  const tile = freeTileNear(world, building, next)
  if (!tile) return
  building.queue.shift()
  building.produceProgress = 0
  const unit = spawnUnit(world, building.camp, next, tile)
  if (building.rally) assignGoal(world, unit, building.rally)
}
