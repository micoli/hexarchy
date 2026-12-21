import { ABILITIES, type AbilityId } from '../content/abilities'
import type { BuildingId } from '../content/buildings'
import { activeAbilitiesOf } from '../content/factions'
import type { BotDifficulty } from '../content/netRules'
import type { ResourceId } from '../content/resources'
import { UNITS, type UnitId } from '../content/units'
import type { Axial } from '../shared/hex'
import { tileIndex } from '../shared/hexMap'
import { placementIssue } from './construction'
import { isDetectedBy } from './detection'
import { isPassable } from './pathfinding'
import { isExploredBy, isVisibleTo } from './vision'
import { eliteCountOf, isIllusion, populationCapOf, populationOf, type World } from './world'

export interface BotMemory {
  id: number
  tile: Axial
}

export interface BotState {
  difficulty: BotDifficulty
  scriptIndex: number
  attacking: boolean
  enemyBuildings: BotMemory[]
  // The Bot fires no active Capacité before this Tick, so that it does not empty its Cristal on the first chance.
  abilityHoldUntil: number
  // Unspent actions, in order-minutes per Tick: ACTION_COST buys one Order.
  actionCredit: number
}

export interface BotUnit {
  id: number
  kind: UnitId
  tile: Axial
  hp: number
  // 'idle' means no task, no goal and no combat order.
  activity: 'idle' | 'gather' | 'build' | 'moving'
  combat: 'none' | 'attack' | 'amove'
  engaged: boolean
  burrowed: boolean
  illusion: boolean
}

export interface BotBuilding {
  id: number
  kind: BuildingId
  tile: Axial
  complete: boolean
  queueLength: number
  rally: Axial | null
}

export interface BotEnemyUnit {
  id: number
  kind: UnitId
  tile: Axial
  hp: number
}

export interface BotEnemyBuilding {
  id: number
  kind: BuildingId
  tile: Axial
}

export interface BotDeposit {
  id: number
  tile: Axial
  resource: ResourceId
}

// Everything a Bot may know: its own Camp, what its Brouillard de guerre shows, and the public map layout. Nothing else crosses over.
export interface BotView {
  tick: number
  camp: number
  factionId: string
  ore: number
  crystal: number
  tier: number
  population: number
  populationCap: number
  eliteCount: number
  researching: boolean
  // Active Capacités of the Faction in unlock order, with whether each one is usable right now (Palier, recharge).
  abilities: { id: AbilityId; ready: boolean }[]
  units: BotUnit[]
  buildings: BotBuilding[]
  enemyUnits: BotEnemyUnit[]
  enemyBuildings: BotEnemyBuilding[]
  deposits: BotDeposit[]
  startSlots: Axial[]
  isVisible(tile: Axial): boolean
  isExplored(tile: Axial): boolean
  canPlace(kind: BuildingId, tile: Axial): boolean
  isPassable(tile: Axial): boolean
}

export const createBotView = (world: World, campId: number): BotView => {
  const camp = world.camps[campId]!
  const seenEnemy = <T extends { camp: number; tile: Axial }>(entity: T) =>
    entity.camp !== campId && !world.camps[entity.camp]!.eliminated && isVisibleTo(world, campId, entity.tile)
  return {
    tick: world.tick,
    camp: campId,
    factionId: camp.factionId,
    ore: camp.ore,
    crystal: camp.crystal,
    tier: camp.tier,
    population: populationOf(world, campId),
    populationCap: populationCapOf(world, campId),
    eliteCount: eliteCountOf(world, campId),
    researching: camp.research !== null,
    abilities: activeAbilitiesOf(camp.factionId).map((id, slot) => ({
      id,
      ready: camp.abilityReadyAt[slot]! <= world.tick && ABILITIES[id].tier <= camp.tier,
    })),
    units: world.units
      .filter((unit) => unit.camp === campId)
      .map((unit) => ({
        id: unit.id,
        kind: unit.kind,
        tile: unit.tile,
        hp: unit.hp,
        activity:
          unit.task.kind === 'gather'
            ? 'gather'
            : unit.task.kind === 'build'
              ? 'build'
              : unit.goal !== null || unit.path.length > 0
                ? 'moving'
                : 'idle',
        combat: unit.order.kind,
        engaged: unit.target !== null,
        burrowed: unit.burrowed,
        illusion: isIllusion(unit),
      })),
    buildings: world.buildings
      .filter((building) => building.camp === campId)
      .map((building) => ({
        id: building.id,
        kind: building.kind,
        tile: building.tile,
        complete: building.complete,
        queueLength: building.queue.length,
        rally: building.rally,
      })),
    enemyUnits: world.units
      .filter((unit) => seenEnemy(unit) && (!unit.burrowed || isDetectedBy(world, unit, campId)))
      .map((unit) => ({ id: unit.id, kind: unit.kind, tile: unit.tile, hp: isIllusion(unit) ? UNITS[unit.kind].hp : unit.hp })),
    enemyBuildings: world.buildings.filter(seenEnemy).map((building) => ({ id: building.id, kind: building.kind, tile: building.tile })),
    deposits: world.deposits
      .filter((deposit) => isExploredBy(world, campId, deposit.tile))
      .map((deposit) => ({ id: deposit.id, tile: deposit.tile, resource: deposit.resource })),
    startSlots: world.starts,
    isVisible: (tile) => isVisibleTo(world, campId, tile),
    isExplored: (tile) => isExploredBy(world, campId, tile),
    isPassable: (tile) => {
      const index = tileIndex(world.map, tile)
      return index >= 0 && isPassable(world.map, index)
    },
    canPlace: (kind, tile) => {
      const issue = placementIssue(world, campId, kind, tile)
      return issue === null || issue === 'insufficient-resources'
    },
  }
}
