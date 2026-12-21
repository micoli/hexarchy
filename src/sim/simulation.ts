import { BOT_PROFILES } from '../content/botProfiles'
import type { BuildingId } from '../content/buildings'
import { BUILDINGS } from '../content/buildings'
import type { MatchPreset } from '../content/matchPresets'
import { RULES } from '../content/rules'
import { UNITS, type UnitId } from '../content/units'
import { encodeBits } from '../shared/bits'
import type { HexMap } from '../shared/hexMap'
import type { Order, SimEvent, TimedOrder } from '../shared/orders'
import type { Snapshot } from '../shared/snapshot'
import { applyRegeneration, updateIllusions } from './abilities'
import { thinkBot } from './bot'
import { createBotView } from './botView'
import { regenerateShields, removeDestroyed, stepUnitCombat } from './combat'
import { isDetectedBy } from './detection'
import { updateTask, workTileOf } from './economy'
import { createHasher, hashMapTerrain } from './hash'
import { applyHazards, hazardSnapshots } from './hazards'
import { stepMovement } from './movement'
import { applyOrder } from './orders'
import { updateProduction } from './production'
import { updateResearch } from './research'
import { type CampSetup, createWorldState } from './setup'
import { checkOutcome, updateEliminations } from './victory'
import { updateVision } from './vision'
import { eliteCountOf, isIllusion, populationCapOf, populationOf, type UnitState, type World } from './world'
import type { GeneratedWorld } from './worldGenerator'

export interface SimulationConfig {
  world: GeneratedWorld
  preset: MatchPreset
  camps?: CampSetup[]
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

export const createSimulation = ({ world: generated, preset, camps }: SimulationConfig): Simulation => {
  const world = createWorldState(generated, preset, camps)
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
      const orders = pending.splice(0)
      if (world.outcome) return
      for (const { order, camp } of orders) orderLog.push({ tick: world.tick + 1, camp, order })
      stepWorld(world, orders)
    },
    drainEvents: () => world.events.splice(0),
    snapshot: () => takeSnapshot(world),
    hash: () => hashWorld(world, mapHash),
  }
}

export const stepWorld = (world: World, orders: readonly { order: Order; camp: number }[]) => {
  world.tick += 1
  world.shots = []
  world.blasts = []
  world.pathBudget = RULES.pathSearchesPerTick
  for (const { order, camp } of orders) applyOrder(world, order, camp)
  runBots(world)
  for (const unit of world.units) {
    stepMovement(world, unit)
    updateTask(world, unit)
    stepUnitCombat(world, unit)
  }
  applyHazards(world)
  removeDestroyed(world)
  updateIllusions(world)
  applyRegeneration(world)
  regenerateShields(world)
  for (const building of world.buildings) updateProduction(world, building)
  updateResearch(world)
  updateEliminations(world)
  updateVision(world)
  world.outcome = checkOutcome(world)
}

const runBots = (world: World) => {
  for (const camp of world.camps) {
    if (!camp.bot || camp.eliminated) continue
    if ((world.tick + camp.id) % BOT_PROFILES[camp.bot.difficulty].thinkInterval !== 0) continue
    world.actingCamp = camp.id
    for (const order of thinkBot(camp.bot, createBotView(world, camp.id))) applyOrder(world, order, camp.id)
  }
}

const detectors = (world: World, unit: UnitState) =>
  world.camps.filter((camp) => camp.id !== unit.camp && isDetectedBy(world, unit, camp.id)).map((camp) => camp.id)

export const takeSnapshot = (world: World): Snapshot => ({
  tick: world.tick,
  camps: world.camps.map((camp) => ({
    id: camp.id,
    factionId: camp.factionId,
    eliminated: camp.eliminated,
    eliteCount: eliteCountOf(world, camp.id),
    researchTier: camp.research?.tier ?? 0,
    researchProgress: camp.research?.progress ?? 0,
    abilityCooldowns: camp.abilityReadyAt.map((readyAt) => Math.max(0, readyAt - world.tick)),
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
    constructing: unit.task.kind === 'build',
    workTile: workTileOf(world, unit),
    hp: unit.hp,
    shield: unit.shield,
    stance: unit.stance,
    burrowed: unit.burrowed,
    illusion: isIllusion(unit),
    detectedBy: unit.burrowed ? detectors(world, unit) : [],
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
    hp: building.hp,
    shield: building.shield,
  })),
  deposits: world.deposits.map((deposit) => ({ id: deposit.id, tile: deposit.tile, resource: deposit.resource, amount: deposit.amount })),
  fog: world.vision.map((vision) => ({ visible: encodeBits(vision.visible), explored: encodeBits(vision.explored) })),
  shots: world.shots,
  blasts: world.blasts,
  hazards: hazardSnapshots(world),
  outcome: world.outcome,
})

const RESOURCE_CODE = { ore: 0, crystal: 1 }
const unitCode = (kind: UnitId) => Object.keys(UNITS).indexOf(kind)
const buildingCode = (kind: BuildingId) => Object.keys(BUILDINGS).indexOf(kind)
const STANCE_CODE = { aggressive: 0, defensive: 1 }
const ORDER_CODE = { none: 0, attack: 1, amove: 2 }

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
    hasher.int(camp.eliminated ? 1 : 0)
    for (const readyAt of camp.abilityReadyAt) hasher.int(readyAt)
    hasher.int(camp.crystalMined)
    hasher.int(camp.kills)
    hasher.int(camp.research ? camp.research.tier * 10000 + camp.research.progress : 0)
    const bot = camp.bot
    hasher.int(bot ? 1 + Object.keys(BOT_PROFILES).indexOf(bot.difficulty) : 0)
    if (bot) {
      hasher.int(bot.scriptIndex)
      hasher.int(bot.attacking ? 1 : 0)
      hasher.int(bot.abilityHoldUntil)
      for (const memory of bot.enemyBuildings) hasher.int(memory.id)
    }
  }
  for (const deposit of world.deposits) {
    hasher.int(deposit.id)
    hasher.int(deposit.amount)
  }
  for (const building of world.buildings) {
    hasher.int(building.id)
    hasher.int(buildingCode(building.kind))
    tile(building.tile)
    tile(building.rally)
    hasher.int(building.hp)
    hasher.int(building.shield)
    hasher.int(building.progress)
    hasher.int(building.produceProgress)
    for (const queued of building.queue) hasher.int(unitCode(queued))
  }
  for (const unit of world.units) {
    hasher.int(unit.id)
    hasher.int(unit.camp)
    hasher.int(unitCode(unit.kind))
    tile(unit.tile)
    tile(unit.next)
    hasher.int(unit.progress)
    hasher.int(unit.duration)
    hasher.int(unit.waiting)
    hasher.int(unit.pathPending ? 1 : 0)
    hasher.int(unit.hp)
    hasher.int(unit.shield)
    hasher.int(unit.cooldown)
    hasher.int(unit.burrowed ? 1 : 0)
    hasher.int(unit.ambushUntil)
    hasher.int(unit.illusionUntil)
    hasher.int(unit.hasteUntil)
    hasher.int(STANCE_CODE[unit.stance])
    hasher.int(ORDER_CODE[unit.order.kind])
    if (unit.order.kind === 'amove') tile(unit.order.goal)
    hasher.int(unit.target ? unit.target.id + (unit.target.kind === 'unit' ? 1 : 2) * 1000003 : -1)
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
