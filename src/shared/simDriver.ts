import type { MatchDuration } from '../content/matchPresets'
import type { CampSetup } from '../sim/setup'
import type { GeneratedWorld } from '../sim/worldGenerator'
import type { Order, SimEvent, TimedOrder } from './orders'
import type { Snapshot } from './snapshot'

export interface SimFrame {
  snapshot: Snapshot
  events: SimEvent[]
  // Orders applied since the previous frame, with the Tick at which each one took effect.
  applied: TimedOrder[]
  // State hash after this Tick, for Replay integrity.
  hash: number
}

export interface SimStart {
  world: GeneratedWorld
  camps: CampSetup[]
  duration: MatchDuration
  replay: { orders: TimedOrder[]; untilTick: number }
}

export interface SimDriver {
  start(start: SimStart): void
  enqueue(order: Order, camp: number): void
  dispose(): void
}

export type SimDriverFactory = (onFrame: (frame: SimFrame) => void) => SimDriver
