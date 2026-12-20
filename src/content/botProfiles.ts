import type { FactionId } from './factions'
import type { BotDifficulty } from './netRules'
import type { UnitId } from './units'

export interface BotProfile {
  // The three tuning knobs of a difficulty; the rest follows from them.
  expansionSpeed: number
  aggression: number
  microPrecision: number
  thinkInterval: number
  workerTarget: number
  barracksTarget: number
  attackArmySize: number
  researchTier3: boolean
}

export const BOT_PROFILES: Record<BotDifficulty, BotProfile> = {
  easy: {
    expansionSpeed: 1,
    aggression: 1,
    microPrecision: 0,
    thinkInterval: 20,
    workerTarget: 5,
    barracksTarget: 1,
    attackArmySize: 14,
    researchTier3: false,
  },
  normal: {
    expansionSpeed: 2,
    aggression: 2,
    microPrecision: 50,
    thinkInterval: 15,
    workerTarget: 7,
    barracksTarget: 2,
    attackArmySize: 10,
    researchTier3: true,
  },
  hard: {
    expansionSpeed: 3,
    aggression: 3,
    microPrecision: 100,
    thinkInterval: 10,
    workerTarget: 9,
    barracksTarget: 3,
    attackArmySize: 7,
    researchTier3: true,
  },
}

const DEFAULT_SCRIPT: readonly UnitId[] = ['infantry', 'shooter', 'shooter', 'infantry', 'mortar', 'shooter']

// Production order of the Bot army; items locked by tier, Faction or the elite cap are skipped.
export const ARMY_SCRIPTS: Record<FactionId, readonly UnitId[]> = {
  aerians: DEFAULT_SCRIPT,
  artillerists: DEFAULT_SCRIPT,
  guardians: ['infantry', 'shooter', 'warden', 'shooter', 'warden', 'infantry', 'mortar', 'warden', 'titan'],
  illusionists: DEFAULT_SCRIPT,
  burrowers: DEFAULT_SCRIPT,
  swarm: DEFAULT_SCRIPT,
}
