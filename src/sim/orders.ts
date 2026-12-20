import { hexDistance } from '../shared/hex'
import type { Order } from '../shared/orders'
import { applyBuild } from './construction'
import { startGathering } from './economy'
import { assignGoal } from './movement'
import { nearestPassableTiles } from './pathfinding'
import { applyProduce, applyRally } from './production'
import { findBuilding, findDeposit, findUnit, reject, type UnitState, type World } from './world'

const orderedUnits = (world: World, ids: readonly number[]) =>
  [...new Set(ids)]
    .sort((a, b) => a - b)
    .map((id) => findUnit(world, id))
    .filter((unit) => unit !== undefined)

const applyMove = (world: World, order: Extract<Order, { kind: 'move' }>) => {
  const units = orderedUnits(world, order.unitIds)
  if (units.length === 0) return reject(world, 'invalid')
  const ids = new Set(units.map((unit) => unit.id))
  const heldByOthers = (index: number) => {
    if (world.obstacles.has(index)) return true
    const holder = world.reserved.get(index)
    return holder !== undefined && !ids.has(holder)
  }
  const targets = nearestPassableTiles(world.map, order.target, units.length, heldByOthers)
  for (const unit of units) {
    if (targets.length === 0) return
    let best = 0
    for (let i = 1; i < targets.length; i++) {
      if (hexDistance(unit.tile, targets[i]!) < hexDistance(unit.tile, targets[best]!)) best = i
    }
    unit.task = { kind: 'idle' }
    assignGoal(world, unit, targets.splice(best, 1)[0]!)
  }
}

const applyCollect = (world: World, order: Extract<Order, { kind: 'collect' }>) => {
  const deposit = findDeposit(world, order.depositId)
  const workers = orderedUnits(world, order.unitIds).filter((unit: UnitState) => unit.kind === 'worker')
  if (!deposit || workers.length === 0) return reject(world, 'invalid')
  for (const worker of workers) startGathering(world, worker, deposit)
}

const ownsSubjects = (world: World, order: Order, camp: number) => {
  if (order.kind === 'produce' || order.kind === 'rally') return findBuilding(world, order.buildingId)?.camp === camp
  if (order.kind === 'build') return findUnit(world, order.unitId)?.camp === camp
  return order.unitIds.every((id) => findUnit(world, id)?.camp === camp)
}

export const applyOrder = (world: World, order: Order, camp: number) => {
  world.actingCamp = camp
  if (!ownsSubjects(world, order, camp)) return reject(world, 'invalid')
  if (order.kind === 'move') return applyMove(world, order)
  if (order.kind === 'collect') return applyCollect(world, order)
  if (order.kind === 'build') return applyBuild(world, order.unitId, order.building, order.tile)
  if (order.kind === 'produce') return applyProduce(world, order.buildingId, order.unit)
  return applyRally(world, order.buildingId, order.tile)
}
