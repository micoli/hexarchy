import type { FactionId } from './factions'
import type { BotDifficulty } from './netRules'
import type { UnitId } from './units'

export interface BotProfile {
  // The three tuning knobs of a difficulty; the rest follows from them.
  expansionSpeed: number
  aggression: number
  microPrecision: number
  thinkInterval: number
  // Orders a Bot may give per minute, so that it does not outpace a human player.
  actionsPerMinute: number
  workerTarget: number
  barracksTarget: number
  attackArmySize: number
  researchTier3: boolean
  // Enemies a Bot wants to catch in one active Capacité before firing it; skilled Bots settle for less.
  abilityMinTargets: number
  // Ticks a Bot waits before using the same Capacité again, on top of its recharge.
  abilityPatience: number
}

export const BOT_PROFILES: Record<BotDifficulty, BotProfile> = {
  easy: {
    expansionSpeed: 1,
    aggression: 1,
    microPrecision: 0,
    thinkInterval: 20,
    actionsPerMinute: 20,
    workerTarget: 5,
    barracksTarget: 1,
    attackArmySize: 14,
    researchTier3: false,
    abilityMinTargets: 4,
    abilityPatience: 200,
  },
  normal: {
    expansionSpeed: 2,
    aggression: 2,
    microPrecision: 50,
    thinkInterval: 15,
    actionsPerMinute: 40,
    workerTarget: 7,
    barracksTarget: 2,
    attackArmySize: 10,
    researchTier3: true,
    abilityMinTargets: 3,
    abilityPatience: 80,
  },
  hard: {
    expansionSpeed: 3,
    aggression: 3,
    microPrecision: 100,
    thinkInterval: 10,
    actionsPerMinute: 70,
    workerTarget: 9,
    barracksTarget: 3,
    attackArmySize: 7,
    researchTier3: true,
    abilityMinTargets: 2,
    abilityPatience: 0,
  },
}

export interface ArmyScript {
  // Production order of the Bot army; items locked by tier, Faction, building or the elite cap are skipped.
  units: readonly UnitId[]
  // Scales the army size at which the Bot attacks: a Swarm waits for a crowd, a Guardian for a few elites.
  attackSizePercent: number
}

export const ARMY_SCRIPTS: Record<FactionId, ArmyScript> = {
  aerians: {
    units: ['infantry', 'shooter', 'gunship', 'drone', 'gunship', 'shooter', 'skyfortress', 'gunship'],
    attackSizePercent: 100,
  },
  artillerists: {
    units: ['infantry', 'shooter', 'shooter', 'howitzer', 'infantry', 'howitzer', 'mortar', 'railgun', 'howitzer'],
    attackSizePercent: 90,
  },
  guardians: {
    units: ['infantry', 'shooter', 'warden', 'shooter', 'warden', 'infantry', 'mortar', 'warden', 'titan'],
    attackSizePercent: 100,
  },
  illusionists: {
    units: ['infantry', 'shooter', 'trickster', 'shooter', 'trickster', 'drone', 'trickster', 'phantom'],
    attackSizePercent: 100,
  },
  burrowers: {
    units: ['burrower', 'burrower', 'infantry', 'burrower', 'shooter', 'burrower', 'burrower', 'devourer'],
    attackSizePercent: 90,
  },
  swarm: {
    units: ['swarmling', 'swarmling', 'swarmling', 'spitter', 'swarmling', 'swarmling', 'swarmling', 'spitter'],
    attackSizePercent: 200,
  },
}
