import { COMBAT_RULES } from '../content/combat'
import { passivesOf } from '../content/factions'
import { UNITS } from '../content/units'
import { type Axial, hexDistance, hexLine } from '../shared/hex'
import { tileIndex } from '../shared/hexMap'
import { findPath, moveCostAt } from './pathfinding'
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

const pathFor = (world: World, unit: UnitState, from: Axial, goal: Axial) =>
  isAir(unit) ? flightPath(world, from, goal) : findPath(world.map, from, goal, blockedFor(world, unit))

export const assignGoal = (world: World, unit: UnitState, goal: Axial) => {
  unit.goal = goal
  unit.waiting = 0
  unit.path = pathFor(world, unit, unit.next ?? unit.tile, goal)
}

export const stopMoving = (unit: UnitState) => {
  unit.path = []
  unit.goal = null
  unit.waiting = 0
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

const startNextStep = (world: World, unit: UnitState) => {
  const step = unit.path[0]
  if (!step) {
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

export const stepMovement = (world: World, unit: UnitState) => {
  if (unit.next) {
    unit.progress += 1
    if (unit.progress < unit.duration) return
    arrive(world, unit)
  }
  startNextStep(world, unit)
}
