import { BUILDINGS, type BuildingId } from '../content/buildings'
import type { Stance } from '../content/combat'
import type { ResourceId } from '../content/resources'
import { RULES } from '../content/rules'
import { UNITS, type UnitId } from '../content/units'
import { type Axial, hexDistance } from '../shared/hex'
import { type HexMap, tileIndex } from '../shared/hexMap'
import type { RejectReason, SimEvent, TargetKind } from '../shared/orders'
import type { Outcome, ShotSnapshot } from '../shared/snapshot'
import type { BotState } from './botView'
import type { HazardPlan } from './worldGenerator'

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
  hp: number
  // Own shield pool; for a shield generator it also protects the Cases around it.
  shield: number
  lastHitTick: number
  lastHitBy: number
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

export interface TargetRef {
  kind: TargetKind
  id: number
}

export type CombatOrder = { kind: 'none' } | { kind: 'attack' } | { kind: 'amove'; goal: Axial }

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
  hp: number
  shield: number
  lastHitTick: number
  lastHitBy: number
  stance: Stance
  cooldown: number
  order: CombatOrder
  // Current engagement: the explicit target of an attack order, or whatever the unit picked on its own.
  target: TargetRef | null
}

export interface CampState {
  id: number
  factionId: string
  ore: number
  crystal: number
  tier: number
  eliminated: boolean
  bot: BotState | null
  research: { tier: number; progress: number } | null
  crystalMined: number
  kills: number
}

export interface CampVision {
  visible: Uint8Array
  explored: Uint8Array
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
  // Air-layer Réservation de Case, independent of the ground one.
  airReserved: Map<number, number>
  starts: Axial[]
  vision: CampVision[]
  hazards: HazardPlan[]
  endTick: number
  outcome: Outcome | null
  shots: ShotSnapshot[]
  events: SimEvent[]
  // Camp whose Order is being applied, so rejections reach the right Joueur.
  actingCamp: number
}

export const reject = (world: World, reason: RejectReason) => {
  if (world.camps[world.actingCamp]?.bot) return
  world.events.push({ tick: world.tick, kind: 'rejected', reason, camp: world.actingCamp })
}

export const isAir = (unit: UnitState) => UNITS[unit.kind].layer === 'air'

export const reservationsFor = (world: World, unit: UnitState) => (isAir(unit) ? world.airReserved : world.reserved)

export const blockedFor = (world: World, unit: UnitState) => (index: number) => {
  if (!isAir(unit) && world.obstacles.has(index)) return true
  const holder = reservationsFor(world, unit).get(index)
  return holder !== undefined && holder !== unit.id
}

export const findUnit = (world: World, id: number) => world.units.find((unit) => unit.id === id)
export const findBuilding = (world: World, id: number) => world.buildings.find((building) => building.id === id)
export const findTarget = (world: World, ref: TargetRef) => (ref.kind === 'unit' ? findUnit(world, ref.id) : findBuilding(world, ref.id))

export const findDeposit = (world: World, id: number) => world.deposits.find((deposit) => deposit.id === id)

export const populationOf = (world: World, camp: number) => {
  const alive = world.units.filter((unit) => unit.camp === camp).reduce((sum, unit) => sum + UNITS[unit.kind].population, 0)
  const queued = world.buildings
    .filter((building) => building.camp === camp)
    .reduce((sum, building) => sum + building.queue.reduce((count, unit) => count + UNITS[unit].population, 0), 0)
  return alive + queued
}

export const eliteCountOf = (world: World, camp: number) => {
  const alive = world.units.filter((unit) => unit.camp === camp && UNITS[unit.kind].elite).length
  const queued = world.buildings
    .filter((building) => building.camp === camp)
    .reduce((sum, building) => sum + building.queue.filter((unit) => UNITS[unit].elite).length, 0)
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
