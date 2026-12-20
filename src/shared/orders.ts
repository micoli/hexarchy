import type { Axial } from './hex'

export type Order = { kind: 'move'; unitIds: readonly number[]; target: Axial }

export interface TimedOrder {
  tick: number
  order: Order
}
