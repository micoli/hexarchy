import { BUILDINGS, type BuildingId } from '../content/buildings'
import type { ResourceId } from '../content/resources'
import { RULES } from '../content/rules'
import { UNITS, type UnitId } from '../content/units'
import { type Axial, hexDistance } from '../shared/hex'
import { type HexMap, tileIndex } from '../shared/hexMap'
import type { RejectReason, SimEvent } from '../shared/orders'

export interface DepositState {
  id: number
  tile: Axial
  resource: ResourceId
  amount: number
}

export interface BuildingState {
  id: number
  camp: number
  kind: BuildingId
  tile: Axial
  progress: number
  complete: boolean
  queue: UnitId[]
  produceProgress: number
  rally: Axial | null
}

export type Task =
  | { kind: 'idle' }
  | {
      kind: 'gather'
      depositId: number
      resource: ResourceId
      phase: 'approach' | 'mine' | 'return'
      timer: number
      carried: number
      wait: number
    }
  | { kind: 'build'; buildingId: number; wait: number }

export interface UnitState {
  id: number
  camp: number
  kind: UnitId
  tile: Axial
  next: Axial | null
  progress: number
  duration: number
  path: Axial[]
  goal: Axial | null
  waiting: number
  task: Task
}

export interface CampState {
  id: number
  ore: number
  crystal: number
  tier: number
}

export interface World {
  map: HexMap
  tick: number
  camps: CampState[]
  units: UnitState[]
  buildings: BuildingState[]
  deposits: DepositState[]
  // Ground-layer Réservation de Case: a unit holds its own tile, plus the tile it is entering.
  reserved: Map<number, number>
  // Tiles taken by a building or a deposit, which no unit can enter.
  obstacles: Set<number>
  nextUnitId: number
  nextBuildingId: number
  nextDepositId: number
  events: SimEvent[]
  // Camp whose Order is being applied, so rejections reach the right Joueur.
  actingCamp: number
}

export const reject = (world: World, reason: RejectReason) => {
  world.events.push({ tick: world.tick, kind: 'rejected', reason, camp: world.actingCamp })
}

export const blockedFor = (world: World, unit: UnitState) => (index: number) => {
  if (world.obstacles.has(index)) return true
  const holder = world.reserved.get(index)
  return holder !== undefined && holder !== unit.id
}

export const findUnit = (world: World, id: number) => world.units.find((unit) => unit.id === id)
export const findBuilding = (world: World, id: number) => world.buildings.find((building) => building.id === id)
export const findDeposit = (world: World, id: number) => world.deposits.find((deposit) => deposit.id === id)

export const populationOf = (world: World, camp: number) => {
  const alive = world.units.filter((unit) => unit.camp === camp).reduce((sum, unit) => sum + UNITS[unit.kind].population, 0)
  const queued = world.buildings
    .filter((building) => building.camp === camp)
    .reduce((sum, building) => sum + building.queue.reduce((count, unit) => count + UNITS[unit].population, 0), 0)
  return alive + queued
}

export const populationCapOf = (world: World, camp: number) => {
  const bonus = world.buildings
    .filter((building) => building.camp === camp && building.complete)
    .reduce((sum, building) => sum + BUILDINGS[building.kind].populationBonus, 0)
  return Math.min(RULES.populationHardCap, bonus)
}

export const isInInfluence = (world: World, camp: number, tile: Axial) =>
  world.buildings.some(
    (building) =>
      building.camp === camp && building.complete && hexDistance(building.tile, tile) <= BUILDINGS[building.kind].influenceRadius,
  )

export const occupantOf = (world: World, tile: Axial) => {
  const index = tileIndex(world.map, tile)
  return { obstacle: world.obstacles.has(index), unit: world.reserved.get(index) }
}
