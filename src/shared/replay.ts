import type { MatchDuration } from '../content/matchPresets'
import type { BotDifficulty } from '../content/netRules'
import type { TimedOrder } from './orders'

export interface ReplayCamp {
  factionId: string
  // The difficulty the Camp started with; later hand-overs to a Bot are in the Order log.
  bot: BotDifficulty | null
  name: string
  colorIndex: number
}

// Everything needed to play a finished game again: the Seed, the setup and every Order, plus the state hash that proves it ends the same.
export interface ReplayRecord {
  version: 1
  id: string
  savedAt: number
  seed: number
  bodyId: string
  duration: MatchDuration
  camps: ReplayCamp[]
  orders: TimedOrder[]
  endTick: number
  finalHash: number
  winner: number | null
  reason: 'elimination' | 'points'
}
