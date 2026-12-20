import type { Order } from '../shared/orders'
import type { SimFrame, SimStart } from '../shared/simDriver'

export type ToWorker = { type: 'start'; start: SimStart } | { type: 'order'; order: Order; camp: number }

export interface FromWorker {
  type: 'frame'
  frame: SimFrame
  hash: number
}
