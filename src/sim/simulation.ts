import { TERRAINS } from '../content/terrains'
import { type Axial, hexDistance } from '../shared/hex'
import { type HexMap, mapCenter, tileAt, tileIndex } from '../shared/hexMap'
import type { Order, TimedOrder } from '../shared/orders'
import type { Snapshot } from '../shared/snapshot'
import { createHasher, hashMapTerrain } from './hash'
import { findPath, isPassable, nearestPassableTiles } from './pathfinding'
import { createRng, deriveSeed } from './rng'

export const TICKS_PER_MOVE_COST = 4
const REPATH_AFTER_WAITING_TICKS = 3
const SPAWN_RADIUS = 4
const SPAWN_STREAM = 1

interface UnitState {
  id: number
  camp: number
  tile: Axial
  next: Axial | null
  progress: number
  duration: number
  path: Axial[]
  goal: Axial | null
  waiting: number
}

export interface SimulationConfig {
  seed: number
  map: HexMap
  unitCount: number
}

export interface Simulation {
  readonly map: HexMap
  readonly tick: number
  readonly orderLog: readonly TimedOrder[]
  enqueue(order: Order): void
  step(): void
  snapshot(): Snapshot
  hash(): number
}

export const createSimulation = ({ seed, map, unitCount }: SimulationConfig): Simulation => {
  const mapHash = hashMapTerrain(map.width, map.height, map.terrains)
  const units = spawnUnits(map, seed, unitCount)
  const unitsById = new Map(units.map((unit) => [unit.id, unit]))
  // Ground-layer Réservation de Case: a unit holds its own tile, plus the tile it is entering.
  const reserved = new Map<number, number>()
  for (const unit of units) reserved.set(tileIndex(map, unit.tile), unit.id)

  const pending: Order[] = []
  const orderLog: TimedOrder[] = []
  let tick = 0

  const blockedFor = (unit: UnitState) => (index: number) => {
    const holder = reserved.get(index)
    return holder !== undefined && holder !== unit.id
  }

  const moveCost = (tile: Axial) => TERRAINS[map.terrains[tileIndex(map, tile)]!]!.moveCost

  const assignGoal = (unit: UnitState, goal: Axial) => {
    unit.goal = goal
    unit.waiting = 0
    unit.path = findPath(map, unit.next ?? unit.tile, goal, blockedFor(unit))
  }

  const applyMove = (order: Extract<Order, { kind: 'move' }>) => {
    const ordered = [...new Set(order.unitIds)]
      .sort((a, b) => a - b)
      .map((id) => unitsById.get(id))
      .filter((unit) => unit !== undefined)
    if (ordered.length === 0) return
    const orderedIds = new Set(ordered.map((unit) => unit.id))
    const heldByOthers = (index: number) => {
      const holder = reserved.get(index)
      return holder !== undefined && !orderedIds.has(holder)
    }
    const targets = nearestPassableTiles(map, order.target, ordered.length, heldByOthers)
    for (const unit of ordered) {
      if (targets.length === 0) return
      let best = 0
      for (let i = 1; i < targets.length; i++) {
        if (hexDistance(unit.tile, targets[i]!) < hexDistance(unit.tile, targets[best]!)) best = i
      }
      assignGoal(unit, targets.splice(best, 1)[0]!)
    }
  }

  const arrive = (unit: UnitState) => {
    reserved.delete(tileIndex(map, unit.tile))
    unit.tile = unit.next!
    unit.next = null
    unit.progress = 0
    unit.duration = 0
  }

  const repath = (unit: UnitState) => {
    unit.waiting = 0
    if (!unit.goal) return
    unit.path = findPath(map, unit.tile, unit.goal, blockedFor(unit))
  }

  const startNextStep = (unit: UnitState) => {
    const step = unit.path[0]
    if (!step) {
      unit.goal = null
      return
    }
    const index = tileIndex(map, step)
    if (reserved.has(index)) {
      unit.waiting += 1
      if (unit.waiting >= REPATH_AFTER_WAITING_TICKS) repath(unit)
      return
    }
    unit.path.shift()
    reserved.set(index, unit.id)
    unit.next = step
    unit.progress = 0
    unit.duration = Math.ceil(moveCost(step) * TICKS_PER_MOVE_COST)
    unit.waiting = 0
  }

  const updateUnit = (unit: UnitState) => {
    if (unit.next) {
      unit.progress += 1
      if (unit.progress < unit.duration) return
      arrive(unit)
    }
    startNextStep(unit)
  }

  return {
    map,
    get tick() {
      return tick
    },
    get orderLog() {
      return orderLog
    },
    enqueue: (order) => {
      pending.push(order)
    },
    step: () => {
      tick += 1
      for (const order of pending.splice(0)) {
        orderLog.push({ tick, order })
        applyMove(order)
      }
      for (const unit of units) updateUnit(unit)
    },
    snapshot: () => ({
      tick,
      units: units.map((unit) => ({
        id: unit.id,
        camp: unit.camp,
        tile: unit.tile,
        next: unit.next,
        progress: unit.progress,
        duration: unit.duration,
      })),
    }),
    hash: () => {
      const hasher = createHasher()
      hasher.int(mapHash)
      hasher.int(tick)
      for (const unit of units) {
        hasher.int(unit.id)
        hasher.int(unit.tile.q)
        hasher.int(unit.tile.r)
        hasher.int(unit.next ? unit.next.q : -1)
        hasher.int(unit.next ? unit.next.r : -1)
        hasher.int(unit.progress)
        hasher.int(unit.duration)
        hasher.int(unit.waiting)
        hasher.int(unit.path.length)
        for (const step of unit.path) {
          hasher.int(step.q)
          hasher.int(step.r)
        }
      }
      return hasher.result()
    },
  }
}

const spawnUnits = (map: HexMap, seed: number, count: number): UnitState[] => {
  const rng = createRng(deriveSeed(seed, SPAWN_STREAM))
  const center = mapCenter(map)
  const candidates: Axial[] = []
  for (let index = 0; index < map.terrains.length; index++) {
    const tile = tileAt(map, index)
    if (isPassable(map, index) && hexDistance(tile, center) <= SPAWN_RADIUS) candidates.push(tile)
  }
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = rng.int(i + 1)
    ;[candidates[i], candidates[j]] = [candidates[j]!, candidates[i]!]
  }
  return candidates.slice(0, count).map((tile, id) => ({
    id,
    camp: 0,
    tile,
    next: null,
    progress: 0,
    duration: 0,
    path: [],
    goal: null,
    waiting: 0,
  }))
}
