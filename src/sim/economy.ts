import { BUILDINGS } from '../content/buildings'
import { RULES } from '../content/rules'
import { UNITS } from '../content/units'
import { type Axial, hexDistance } from '../shared/hex'
import { tileIndex } from '../shared/hexMap'
import { assignGoal, isAdjacent, isSettled, stopMoving } from './movement'
import { type BuildingState, type DepositState, findBuilding, findDeposit, type Task, type UnitState, type World } from './world'

type GatherTask = Extract<Task, { kind: 'gather' }>

const closest = <T extends { id: number; tile: Axial }>(from: Axial, candidates: readonly T[]) =>
  candidates.reduce<T | undefined>((best, candidate) => {
    if (!best) return candidate
    const delta = hexDistance(from, candidate.tile) - hexDistance(from, best.tile)
    return delta < 0 || (delta === 0 && candidate.id < best.id) ? candidate : best
  }, undefined)

export const nearestDropOff = (world: World, unit: UnitState): BuildingState | undefined =>
  closest(
    unit.tile,
    world.buildings.filter((building) => building.camp === unit.camp && building.complete && BUILDINGS[building.kind].dropOff),
  )

const nearestDeposit = (world: World, unit: UnitState, resource: GatherTask['resource']): DepositState | undefined =>
  closest(
    unit.tile,
    world.deposits.filter((deposit) => deposit.resource === resource),
  )

export const startGathering = (world: World, unit: UnitState, deposit: DepositState) => {
  unit.task = { kind: 'gather', depositId: deposit.id, resource: deposit.resource, phase: 'approach', timer: 0, carried: 0, wait: 0 }
  assignGoal(world, unit, deposit.tile)
}

// Heads for `target` (a building or a deposit: both block movement, so the path ends beside it), retrying while nothing is in reach.
const approach = (world: World, unit: UnitState, task: { wait: number }, target: Axial) => {
  if (!isSettled(unit)) return
  if (task.wait > 0) {
    task.wait -= 1
    return
  }
  assignGoal(world, unit, target)
  task.wait = unit.path.length > 0 ? 0 : RULES.retryTicks
}

const updateGather = (world: World, unit: UnitState, task: GatherTask) => {
  const camp = world.camps[unit.camp]!
  if (task.phase === 'approach') {
    const deposit = findDeposit(world, task.depositId) ?? nearestDeposit(world, unit, task.resource)
    if (!deposit) {
      unit.task = { kind: 'idle' }
      return
    }
    task.depositId = deposit.id
    if (unit.next === null && isAdjacent(unit, deposit.tile)) {
      stopMoving(unit)
      task.phase = 'mine'
      task.timer = 0
      return
    }
    approach(world, unit, task, deposit.tile)
    return
  }

  if (task.phase === 'mine') {
    const deposit = findDeposit(world, task.depositId)
    if (!deposit) {
      task.phase = task.carried > 0 ? 'return' : 'approach'
      return
    }
    task.timer += 1
    if (task.timer < RULES.mineTicks) return
    const taken = Math.min(UNITS[unit.kind].carryCapacity, deposit.amount)
    deposit.amount -= taken
    task.carried = taken
    if (deposit.amount === 0) depleteDeposit(world, deposit)
    task.phase = taken > 0 ? 'return' : 'approach'
    return
  }

  const dropOff = nearestDropOff(world, unit)
  if (!dropOff) return
  if (unit.next === null && isAdjacent(unit, dropOff.tile)) {
    if (task.resource === 'ore') camp.ore += task.carried
    else {
      camp.crystal += task.carried
      camp.crystalMined += task.carried
    }
    task.carried = 0
    task.phase = 'approach'
    return
  }
  approach(world, unit, task, dropOff.tile)
}

const depleteDeposit = (world: World, deposit: DepositState) => {
  world.deposits = world.deposits.filter((candidate) => candidate.id !== deposit.id)
  world.obstacles.delete(tileIndex(world.map, deposit.tile))
}

const updateBuild = (world: World, unit: UnitState, task: Extract<Task, { kind: 'build' }>) => {
  const building = findBuilding(world, task.buildingId)
  if (!building || building.complete) {
    unit.task = { kind: 'idle' }
    return
  }
  if (unit.next !== null || !isAdjacent(unit, building.tile)) {
    approach(world, unit, task, building.tile)
    return
  }
  stopMoving(unit)
  building.progress += 1
  if (building.progress >= BUILDINGS[building.kind].buildTicks) {
    building.complete = true
    unit.task = { kind: 'idle' }
  }
}

// Tile the worker is mining or building, null while it is on its way.
export const workTileOf = (world: World, unit: UnitState): Axial | null => {
  const { task } = unit
  if (task.kind === 'gather') return task.phase === 'mine' ? (findDeposit(world, task.depositId)?.tile ?? null) : null
  if (task.kind !== 'build' || unit.next !== null) return null
  const building = findBuilding(world, task.buildingId)
  return building && isAdjacent(unit, building.tile) ? building.tile : null
}

export const updateTask = (world: World, unit: UnitState) => {
  const { task } = unit
  if (task.kind === 'gather') updateGather(world, unit, task)
  else if (task.kind === 'build') updateBuild(world, unit, task)
}
