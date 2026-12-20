import type { Arrival as BaseArrival, Protocol } from '@micoli/p2p-game'
import type { MatchSave, NetSnapshot, RoomAction } from '../shared/lobby'
import type { Order } from '../shared/orders'

export type Arrival = BaseArrival

export interface GameProtocol extends Protocol {
  arrival: Arrival
  snapshot: NetSnapshot
  input: Order
  action: RoomAction
  save: MatchSave
}
