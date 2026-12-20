import { ACTIVE_SLOTS, DEFAULT_FACTION_ID } from '../content/factions'
import type { MatchPreset } from '../content/matchPresets'
import type { BotDifficulty } from '../content/netRules'
import { RULES } from '../content/rules'
import { TICK_RATE_HZ } from '../shared/constants'
import type { Axial } from '../shared/hex'
import { tileIndex } from '../shared/hexMap'
import { initialBotState } from './bot'
import { addBuilding } from './construction'
import { nearestPassableTiles } from './pathfinding'
import { spawnUnit } from './production'
import { createVision, updateVision } from './vision'
import type { World } from './world'
import type { GeneratedWorld } from './worldGenerator'

export interface CampSetup {
  factionId: string
  bot: BotDifficulty | null
}

export const defaultCampSetups = (count: number): CampSetup[] =>
  Array.from({ length: count }, () => ({ factionId: DEFAULT_FACTION_ID, bot: null }))

export const createWorldState = (
  { map, starts, deposits, hazards }: GeneratedWorld,
  preset: MatchPreset,
  setups: CampSetup[] = defaultCampSetups(starts.length),
): World => {
  const world: World = {
    map,
    tick: 0,
    camps: starts.map((_, id) => {
      const setup = setups[id] ?? defaultCampSetups(1)[0]!
      return {
        id,
        factionId: setup.factionId,
        ore: preset.startingOre,
        crystal: preset.startingCrystal,
        tier: preset.startingTier,
        eliminated: false,
        bot: setup.bot ? initialBotState(setup.bot) : null,
        research: null,
        crystalMined: 0,
        kills: 0,
        abilityReadyAt: Array.from({ length: ACTIVE_SLOTS }, () => 0),
      }
    }),
    units: [],
    buildings: [],
    deposits: [],
    reserved: new Map(),
    airReserved: new Map(),
    undergroundReserved: new Map(),
    obstacles: new Set(),
    nextUnitId: 0,
    nextBuildingId: 0,
    nextDepositId: 0,
    starts,
    vision: starts.map(() => createVision(map.terrains.length)),
    hazards,
    endTick: preset.duration * 60 * TICK_RATE_HZ,
    outcome: null,
    shots: [],
    blasts: [],
    events: [],
    actingCamp: 0,
    pathBudget: RULES.pathSearchesPerTick,
  }

  for (const placement of deposits) {
    world.deposits.push({ id: world.nextDepositId++, ...placement })
    world.obstacles.add(tileIndex(map, placement.tile))
  }

  starts.forEach((start: Axial, camp) => {
    addBuilding(world, camp, 'hq', start, true)
    const tiles = nearestPassableTiles(
      map,
      start,
      preset.startingWorkers,
      (index) => world.obstacles.has(index) || world.reserved.has(index),
    )
    for (const tile of tiles) spawnUnit(world, camp, 'worker', tile)
  })
  updateVision(world)
  return world
}
