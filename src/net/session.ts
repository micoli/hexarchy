import type {
  Message as LibMessage,
  Replica as LibReplica,
  SavedGame as LibSavedGame,
  SavedGameStore as LibSavedGameStore,
  Transport as LibTransport,
  TransportHandlers as LibTransportHandlers,
  LinkStats,
} from '@micoli/p2p-game'
import type { NetSnapshot, RoomAction } from '../shared/lobby'
import type { Order } from '../shared/orders'
import type { GameProtocol } from './protocol'

export type Message = LibMessage<GameProtocol>
export type Transport = LibTransport<GameProtocol>
export type TransportHandlers = LibTransportHandlers<GameProtocol>
export type Replica = LibReplica<GameProtocol>
export type SavedGame = LibSavedGame<GameProtocol>
export type SavedGameStore = LibSavedGameStore<GameProtocol>
export type { LinkStats }

export type SessionError = 'replaced' | 'hostAway' | null

export interface SessionState {
  snapshot: NetSnapshot | null
  error: SessionError
  // Wall-clock time at which the Hôte was first lost, for the "unreachable for X s" counter.
  awaySince?: number
}

export interface NetSession {
  readonly isHost: boolean
  subscribe(listener: (state: SessionState) => void): () => void
  sendOrder(order: Order): void
  act(action: RoomAction): void
  leave(): void | Promise<void>
}
