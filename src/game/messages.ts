import type { MatchDuration } from '../content/matchPresets'
import type { HexMap } from '../shared/hexMap'
import type { Order, SimEvent } from '../shared/orders'
import type { Snapshot } from '../shared/snapshot'

export interface WorldConfig {
  seed: number
  bodyId: string
  duration: MatchDuration
  campCount: number
}

export type ToWorker = { type: 'start'; config: WorldConfig } | { type: 'order'; order: Order }

export type FromWorker = { type: 'ready'; map: HexMap } | { type: 'snapshot'; snapshot: Snapshot; hash: number; events: SimEvent[] }
