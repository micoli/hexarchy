import { UNITS } from '../content/units'
import { type Axial, hexDistance } from '../shared/hex'
import type { Order } from '../shared/orders'
import { applyAbility, applyBurrow } from './abilities'
import { initialBotState } from './bot'
import { applyBuild } from './construction'
import { startGathering } from './economy'
import { assignGoal, stopMoving } from './movement'
import { nearestPassableTiles } from './pathfinding'
import { applyProduce, applyRally } from './production'
import { applyResearch } from './research'
import { isVisibleTo } from './vision'
import { findBuilding, findDeposit, findTarget, findUnit, isAir, reject, reservationsFor, type UnitState, type World } from './world'

const orderedUnits = (world: World, ids: readonly number[]) =>
  [...new Set(ids)]
    .sort((a, b) => a - b)
    .map((id) => findUnit(world, id))
    .filter((unit) => unit !== undefined)

const clearCombat = (unit: UnitState) => {
  unit.order = { kind: 'none' }
  unit.target = null
}

const spreadOver = (world: World, units: UnitState[], destination: Axial, arrive: (unit: UnitState) => void) => {
  const ids = new Set(units.map((unit) => unit.id))
  const air = units[0] !== undefined && isAir(units[0])
  const reservations = units[0] ? reservationsFor(world, units[0]) : world.reserved
  const heldByOthers = (index: number) => {
    if (!air && world.obstacles.has(index)) return true
    const holder = reservations.get(index)
    return holder !== undefined && !ids.has(holder)
  }
  const targets = nearestPassableTiles(world.map, destination, units.length, heldByOthers)
  for (const unit of units) {
    if (targets.length === 0) return
    let best = 0
    for (let i = 1; i < targets.length; i++) {
      if (hexDistance(unit.tile, targets[i]!) < hexDistance(unit.tile, targets[best]!)) best = i
    }
    unit.task = { kind: 'idle' }
    clearCombat(unit)
    const tile = targets.splice(best, 1)[0]!
    assignGoal(world, unit, tile)
    arrive(unit)
  }
}

// Units that share a Réservation de Case layer move to their destination together.
const byLayer = (units: UnitState[]) => [
  units.filter((unit) => !isAir(unit) && !unit.burrowed),
  units.filter(isAir),
  units.filter((unit) => unit.burrowed),
]

const applyMove = (world: World, order: Extract<Order, { kind: 'move' }>) => {
  const units = orderedUnits(world, order.unitIds)
  if (units.length === 0) return reject(world, 'invalid')
  for (const group of byLayer(units)) spreadOver(world, group, order.target, () => {})
}

const applyAttackMove = (world: World, order: Extract<Order, { kind: 'amove' }>) => {
  const units = orderedUnits(world, order.unitIds).filter((unit) => UNITS[unit.kind].attack !== null)
  if (units.length === 0) return reject(world, 'invalid')
  const march = (unit: UnitState) => {
    if (unit.goal) unit.order = { kind: 'amove', goal: unit.goal }
  }
  for (const group of byLayer(units)) spreadOver(world, group, order.target, march)
}

const applyAttack = (world: World, order: Extract<Order, { kind: 'attack' }>) => {
  const units = orderedUnits(world, order.unitIds).filter((unit) => UNITS[unit.kind].attack !== null)
  const target = findTarget(world, { kind: order.targetKind, id: order.targetId })
  if (!target || units.length === 0 || target.camp === world.actingCamp || !isVisibleTo(world, world.actingCamp, target.tile)) {
    return reject(world, 'invalid')
  }
  for (const unit of units) {
    unit.task = { kind: 'idle' }
    unit.order = { kind: 'attack' }
    unit.target = { kind: order.targetKind, id: order.targetId }
    stopMoving(unit)
  }
}

const applyStop = (world: World, order: Extract<Order, { kind: 'stop' }>) => {
  const units = orderedUnits(world, order.unitIds)
  if (units.length === 0) return reject(world, 'invalid')
  for (const unit of units) {
    unit.task = { kind: 'idle' }
    clearCombat(unit)
    stopMoving(unit)
  }
}

const applyStance = (world: World, order: Extract<Order, { kind: 'stance' }>) => {
  const units = orderedUnits(world, order.unitIds)
  if (units.length === 0 || (order.stance !== 'aggressive' && order.stance !== 'defensive')) return reject(world, 'invalid')
  for (const unit of units) unit.stance = order.stance
}

const applyControl = (world: World, camp: number, bot: Extract<Order, { kind: 'control' }>['bot']) => {
  const state = world.camps[camp]!
  if (bot === null) {
    state.bot = null
    return
  }
  if (state.bot?.difficulty === bot) return
  state.bot = initialBotState(bot)
}

// Sends Workers to finish (or resume) an unfinished building of their Camp.
const applyConstruct = (world: World, unitIds: readonly number[], buildingId: number) => {
  const building = findBuilding(world, buildingId)
  const workers = orderedUnits(world, unitIds).filter((unit) => unit.kind === 'worker')
  if (!building || building.complete || workers.length === 0) return reject(world, 'invalid')
  for (const worker of workers) {
    if (worker.camp !== building.camp) continue
    clearCombat(worker)
    worker.task = { kind: 'build', buildingId, wait: 0 }
    assignGoal(world, worker, building.tile)
  }
}

const applyCollect = (world: World, order: Extract<Order, { kind: 'collect' }>) => {
  const deposit = findDeposit(world, order.depositId)
  const workers = orderedUnits(world, order.unitIds).filter((unit: UnitState) => unit.kind === 'worker')
  if (!deposit || workers.length === 0) return reject(world, 'invalid')
  for (const worker of workers) startGathering(world, worker, deposit)
}

const ownsSubjects = (world: World, order: Order, camp: number) => {
  if (order.kind === 'research' || order.kind === 'control' || order.kind === 'ability') return true
  if (order.kind === 'produce' || order.kind === 'rally') return findBuilding(world, order.buildingId)?.camp === camp
  if (order.kind === 'build') return findUnit(world, order.unitId)?.camp === camp
  return order.unitIds.every((id) => findUnit(world, id)?.camp === camp)
}

export const applyOrder = (world: World, order: Order, camp: number) => {
  world.actingCamp = camp
  if (world.camps[camp]?.eliminated || !ownsSubjects(world, order, camp)) return reject(world, 'invalid')
  if (order.kind === 'control') return applyControl(world, camp, order.bot)
  if (order.kind === 'research') return applyResearch(world, camp)
  if (order.kind === 'ability') return applyAbility(world, camp, order)
  if (order.kind === 'burrow') return applyBurrow(world, order)
  if (order.kind === 'attack') return applyAttack(world, order)
  if (order.kind === 'amove') return applyAttackMove(world, order)
  if (order.kind === 'stop') return applyStop(world, order)
  if (order.kind === 'stance') return applyStance(world, order)
  if (order.kind === 'move') return applyMove(world, order)
  if (order.kind === 'collect') return applyCollect(world, order)
  if (order.kind === 'construct') return applyConstruct(world, order.unitIds, order.buildingId)
  if (order.kind === 'build') return applyBuild(world, order.unitId, order.building, order.tile)
  if (order.kind === 'produce') return applyProduce(world, order.buildingId, order.unit)
  return applyRally(world, order.buildingId, order.tile)
}
