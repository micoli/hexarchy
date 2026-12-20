import { UNITS } from '../content/units'
import { type Axial, hexDistance } from '../shared/hex'
import { tileIndex } from '../shared/hexMap'
import { findPath, moveCostAt } from './pathfinding'
import { blockedFor, type UnitState, type World } from './world'

const REPATH_AFTER_WAITING_TICKS = 3

export const isSettled = (unit: UnitState) => unit.next === null && unit.path.length === 0

export const isAdjacent = (unit: UnitState, tile: Axial) => hexDistance(unit.tile, tile) === 1

export const assignGoal = (world: World, unit: UnitState, goal: Axial) => {
  unit.goal = goal
  unit.waiting = 0
  unit.path = findPath(world.map, unit.next ?? unit.tile, goal, blockedFor(world, unit))
}

export const stopMoving = (unit: UnitState) => {
  unit.path = []
  unit.goal = null
  unit.waiting = 0
}

const arrive = (world: World, unit: UnitState) => {
  world.reserved.delete(tileIndex(world.map, unit.tile))
  unit.tile = unit.next!
  unit.next = null
  unit.progress = 0
  unit.duration = 0
}

const repath = (world: World, unit: UnitState) => {
  unit.waiting = 0
  if (!unit.goal) return
  unit.path = findPath(world.map, unit.tile, unit.goal, blockedFor(world, unit))
}

const startNextStep = (world: World, unit: UnitState) => {
  const step = unit.path[0]
  if (!step) {
    unit.goal = null
    return
  }
  const index = tileIndex(world.map, step)
  if (world.reserved.has(index) || world.obstacles.has(index)) {
    unit.waiting += 1
    if (unit.waiting >= REPATH_AFTER_WAITING_TICKS) repath(world, unit)
    return
  }
  unit.path.shift()
  world.reserved.set(index, unit.id)
  unit.next = step
  unit.progress = 0
  unit.duration = Math.ceil(moveCostAt(world.map, index) * UNITS[unit.kind].moveTicksPerCost)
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
