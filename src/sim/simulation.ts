import type { MatchPreset } from '../content/matchPresets'
import type { HexMap } from '../shared/hexMap'
import type { Order, SimEvent, TimedOrder } from '../shared/orders'
import type { Snapshot } from '../shared/snapshot'
import { updateTask } from './economy'
import { createHasher, hashMapTerrain } from './hash'
import { stepMovement } from './movement'
import { applyOrder } from './orders'
import { updateProduction } from './production'
import { createWorldState } from './setup'
import { populationCapOf, populationOf, type World } from './world'
import type { GeneratedWorld } from './worldGenerator'

export interface SimulationConfig {
  world: GeneratedWorld
  preset: MatchPreset
}

export interface Simulation {
  readonly map: HexMap
  readonly tick: number
  readonly orderLog: readonly TimedOrder[]
  enqueue(order: Order, camp?: number): void
  step(): void
  drainEvents(): SimEvent[]
  snapshot(): Snapshot
  hash(): number
}

export const createSimulation = ({ world: generated, preset }: SimulationConfig): Simulation => {
  const world = createWorldState(generated, preset)
  const mapHash = hashMapTerrain(world.map.width, world.map.height, world.map.terrains)
  const pending: { order: Order; camp: number }[] = []
  const orderLog: TimedOrder[] = []

  return {
    map: world.map,
    get tick() {
      return world.tick
    },
    get orderLog() {
      return orderLog
    },
    enqueue: (order, camp = 0) => {
      pending.push({ order, camp })
    },
    step: () => {
      world.tick += 1
      for (const { order, camp } of pending.splice(0)) {
        orderLog.push({ tick: world.tick, camp, order })
        applyOrder(world, order, camp)
      }
      for (const unit of world.units) {
        stepMovement(world, unit)
        updateTask(world, unit)
      }
      for (const building of world.buildings) updateProduction(world, building)
    },
    drainEvents: () => world.events.splice(0),
    snapshot: () => takeSnapshot(world),
    hash: () => hashWorld(world, mapHash),
  }
}

const takeSnapshot = (world: World): Snapshot => ({
  tick: world.tick,
  camps: world.camps.map((camp) => ({
    id: camp.id,
    ore: camp.ore,
    crystal: camp.crystal,
    tier: camp.tier,
    population: populationOf(world, camp.id),
    populationCap: populationCapOf(world, camp.id),
  })),
  units: world.units.map((unit) => ({
    id: unit.id,
    camp: unit.camp,
    kind: unit.kind,
    tile: unit.tile,
    next: unit.next,
    progress: unit.progress,
    duration: unit.duration,
    carried: unit.task.kind === 'gather' ? unit.task.carried : 0,
  })),
  buildings: world.buildings.map((building) => ({
    id: building.id,
    camp: building.camp,
    kind: building.kind,
    tile: building.tile,
    complete: building.complete,
    buildProgress: building.progress,
    queue: [...building.queue],
    produceProgress: building.produceProgress,
    rally: building.rally,
  })),
  deposits: world.deposits.map((deposit) => ({ id: deposit.id, tile: deposit.tile, resource: deposit.resource, amount: deposit.amount })),
})

const RESOURCE_CODE = { ore: 0, crystal: 1 }
const UNIT_CODE = { worker: 0, infantry: 1, shooter: 2 }
const BUILDING_CODE = { hq: 0, refinery: 1, barracks: 2, generator: 3 }

const hashWorld = (world: World, mapHash: number) => {
  const hasher = createHasher()
  const tile = (value: { q: number; r: number } | null) => {
    hasher.int(value ? value.q : -1)
    hasher.int(value ? value.r : -1)
  }
  hasher.int(mapHash)
  hasher.int(world.tick)
  for (const camp of world.camps) {
    hasher.int(camp.ore)
    hasher.int(camp.crystal)
    hasher.int(camp.tier)
  }
  for (const deposit of world.deposits) {
    hasher.int(deposit.id)
    hasher.int(deposit.amount)
  }
  for (const building of world.buildings) {
    hasher.int(building.id)
    hasher.int(BUILDING_CODE[building.kind])
    tile(building.tile)
    tile(building.rally)
    hasher.int(building.progress)
    hasher.int(building.produceProgress)
    for (const queued of building.queue) hasher.int(UNIT_CODE[queued])
  }
  for (const unit of world.units) {
    hasher.int(unit.id)
    hasher.int(unit.camp)
    hasher.int(UNIT_CODE[unit.kind])
    tile(unit.tile)
    tile(unit.next)
    hasher.int(unit.progress)
    hasher.int(unit.duration)
    hasher.int(unit.waiting)
    for (const step of unit.path) tile(step)
    const { task } = unit
    hasher.int(task.kind === 'idle' ? 0 : task.kind === 'gather' ? 1 : 2)
    if (task.kind === 'gather') {
      hasher.int(task.depositId)
      hasher.int(RESOURCE_CODE[task.resource])
      hasher.int(task.timer)
      hasher.int(task.carried)
      hasher.int(task.wait)
      hasher.int(task.phase === 'approach' ? 0 : task.phase === 'mine' ? 1 : 2)
    } else if (task.kind === 'build') {
      hasher.int(task.buildingId)
      hasher.int(task.wait)
    }
  }
  return hasher.result()
}
