import { COMBAT_RULES } from '../content/combat'
import { passivesOf } from '../content/factions'
import { UNITS } from '../content/units'
import { type Axial, HEX_DIRECTIONS, hexDistance, hexLine } from '../shared/hex'
import { tileIndex } from '../shared/hexMap'
import { findPath, isPassable, moveCostAt } from './pathfinding'
import { blockedFor, isAir, reservationsFor, type UnitState, type World } from './world'

const REPATH_AFTER_WAITING_TICKS = 3

// Percent of the base speed: Faction passive for air units, then the haste of an active Capacité.
const speedPercent = (world: World, unit: UnitState) => {
  const flying = isAir(unit) ? (passivesOf(world.camps[unit.camp]!.factionId).airSpeedPercent ?? 0) : 0
  return 100 + flying + (unit.hasteUntil > world.tick ? COMBAT_RULES.hasteSpeedPercent : 0)
}

export const isSettled = (unit: UnitState) => unit.next === null && unit.path.length === 0

export const isAdjacent = (unit: UnitState, tile: Axial) => hexDistance(unit.tile, tile) === 1

// Air units fly straight over any terrain.
const flightPath = (world: World, from: Axial, goal: Axial) =>
  hexLine(from, goal)
    .slice(1)
    .filter((tile) => tileIndex(world.map, tile) >= 0)

// A ground search costs up to a few hundred expansions: past the Tick's budget the unit keeps its goal and searches on a later Tick.
const pathFor = (world: World, unit: UnitState, from: Axial, goal: Axial) => {
  if (isAir(unit)) return flightPath(world, from, goal)
  if (world.pathBudget <= 0) {
    unit.pathPending = true
    return []
  }
  world.pathBudget -= 1
  unit.pathPending = false
  return findPath(world.map, from, goal, blockedFor(world, unit))
}

export const assignGoal = (world: World, unit: UnitState, goal: Axial) => {
  unit.goal = goal
  unit.waiting = 0
  unit.path = pathFor(world, unit, unit.next ?? unit.tile, goal)
}

export const stopMoving = (unit: UnitState) => {
  unit.path = []
  unit.goal = null
  unit.waiting = 0
  unit.pathPending = false
}

const arrive = (world: World, unit: UnitState) => {
  reservationsFor(world, unit).delete(tileIndex(world.map, unit.tile))
  unit.tile = unit.next!
  unit.next = null
  unit.progress = 0
  unit.duration = 0
}

const repath = (world: World, unit: UnitState) => {
  unit.waiting = 0
  if (!unit.goal) return
  unit.path = pathFor(world, unit, unit.tile, unit.goal)
}

const hasNoFreeNeighbor = (world: World, unit: UnitState) => {
  const blocked = blockedFor(world, unit)
  return HEX_DIRECTIONS.every((direction) => {
    const index = tileIndex(world.map, { q: unit.tile.q + direction.q, r: unit.tile.r + direction.r })
    return index < 0 || !isPassable(world.map, index) || blocked(index)
  })
}

const startNextStep = (world: World, unit: UnitState) => {
  const step = unit.path[0]
  if (!step) {
    if (!unit.goal) return
    if (hasNoFreeNeighbor(world, unit)) {
      unit.waiting = 1
      return
    }
    if (unit.waiting > 0) return repath(world, unit)
    unit.goal = null
    return
  }
  const index = tileIndex(world.map, step)
  const reserved = reservationsFor(world, unit)
  if (reserved.has(index) || (!isAir(unit) && world.obstacles.has(index))) {
    unit.waiting += 1
    if (unit.waiting >= REPATH_AFTER_WAITING_TICKS) repath(world, unit)
    return
  }
  unit.path.shift()
  reserved.set(index, unit.id)
  unit.next = step
  unit.progress = 0
  const base = (isAir(unit) ? 1 : moveCostAt(world.map, index)) * UNITS[unit.kind].moveTicksPerCost
  unit.duration = Math.max(1, Math.round((base * 100) / speedPercent(world, unit)))
  unit.waiting = 0
}

const resolvePendingPath = (world: World, unit: UnitState) => {
  if (!unit.goal) {
    unit.pathPending = false
    return
  }
  unit.path = pathFor(world, unit, unit.next ?? unit.tile, unit.goal)
}

export const stepMovement = (world: World, unit: UnitState) => {
  if (unit.pathPending) resolvePendingPath(world, unit)
  if (unit.next) {
    unit.progress += 1
    if (unit.progress < unit.duration) return
    arrive(world, unit)
  }
  if (unit.pathPending) return
  startNextStep(world, unit)
}
