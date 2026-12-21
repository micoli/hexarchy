import type { MatchDuration } from '../content/matchPresets'
import type { BotDifficulty } from '../content/netRules'
import type { Axial } from './hex'
import type { Order, SimEvent, TimedOrder } from './orders'
import type { ReplayRecord } from './replay'
import type { Snapshot } from './snapshot'

export interface LobbySettings {
  bodyId: string
  seed: number
  duration: MatchDuration
  maxCamps: number
  botDifficulty: BotDifficulty
  // Only Bots play; every human watches as Spectateur.
  botsOnly: boolean
}

export type Presence = 'connected' | 'away'
export type Controller = 'human' | 'bot'
export type Role = 'player' | 'spectator'
export type Phase = 'lobby' | 'playing'

export interface PlayerView {
  id: string
  name: string
  isBot: boolean
  isHost: boolean
  role: Role
  factionId: string
  colorIndex: number
  ready: boolean
  presence: Presence
  controller: Controller
  camp: number | null
  eliminated: boolean
}

export interface ChatMessage {
  id: number
  from: string
  name: string
  text: string
  // Spectators talk among themselves only, so the living never hear what a defeated Camp may have seen.
  channel: 'all' | 'spectators'
}

export interface PingMarker {
  id: number
  from: string
  tile: Axial
}

export interface RoomState {
  phase: Phase
  settings: LobbySettings
  campCount: number
  players: PlayerView[]
  chat: ChatMessage[]
  pings: PingMarker[]
}

export interface NetSnapshot {
  selfId: string
  room: RoomState
  game: Snapshot | null
  events: SimEvent[]
  // Sent once to each guest when the game ends, so they can watch it again later.
  replay?: ReplayRecord
}

export type RoomAction =
  | { kind: 'rename'; name: string }
  | { kind: 'setFaction'; factionId: string }
  | { kind: 'setColor'; colorIndex: number }
  | { kind: 'setReady'; ready: boolean }
  | { kind: 'configure'; changes: Partial<LobbySettings> }
  | { kind: 'addBot' }
  | { kind: 'removeBot'; playerId: string }
  | { kind: 'setBot'; playerId: string; factionId?: string; colorIndex?: number }
  | { kind: 'start' }
  | { kind: 'backToLobby' }
  | { kind: 'chat'; text: string }
  | { kind: 'ping'; tile: Axial }

export interface MatchSave {
  settings: LobbySettings
  phase: Phase
  campCount: number
  tick: number
  orders: TimedOrder[]
  players: SavedPlayer[]
}

export interface SavedPlayer {
  id: string
  name: string
  isBot: boolean
  isHost: boolean
  role: Role
  factionId: string
  colorIndex: number
  ready: boolean
  camp: number | null
}

export type { Order }
