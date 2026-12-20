import { create } from 'zustand'
import type { Connection } from '../net/connect'
import type { SessionError, SessionState } from '../net/session'
import { clearActiveGame } from '../net/storage'
import type { PlayerView, RoomState } from '../shared/lobby'
import type { SimEvent } from '../shared/orders'
import type { Snapshot } from '../shared/snapshot'

export interface LiveFrame {
  game: Snapshot
  events: SimEvent[]
  receivedAt: number
}

interface SessionStoreState {
  connection: Connection | null
  room: RoomState | null
  selfId: string | null
  error: SessionError
  awaySince: number | null
}

const EMPTY: SessionStoreState = { connection: null, room: null, selfId: null, error: null, awaySince: null }

export const useSessionStore = create<SessionStoreState>(() => EMPTY)

const frameListeners = new Set<(frame: LiveFrame) => void>()

export const emitFrame = (frame: LiveFrame) => {
  for (const listener of frameListeners) listener(frame)
}

export const subscribeFrames = (listener: (frame: LiveFrame) => void) => {
  frameListeners.add(listener)
  return () => void frameListeners.delete(listener)
}

export const selfPlayerOf = (room: RoomState | null, selfId: string | null): PlayerView | null =>
  room?.players.find((player) => player.id === selfId) ?? null

let unsubscribe: (() => void) | null = null
let lastRoom = ''
let lastGameTick = -1

const receive = (state: SessionState) => {
  const { snapshot } = state
  if (snapshot) {
    const serialized = JSON.stringify(snapshot.room)
    if (serialized !== lastRoom) {
      lastRoom = serialized
      useSessionStore.setState({ room: snapshot.room, selfId: snapshot.selfId })
    }
    if (snapshot.game && snapshot.game.tick !== lastGameTick) {
      lastGameTick = snapshot.game.tick
      const frame: LiveFrame = { game: snapshot.game, events: snapshot.events, receivedAt: performance.now() }
      for (const listener of frameListeners) listener(frame)
    }
    if (!snapshot.game) lastGameTick = -1
  }
  const { error } = useSessionStore.getState()
  const awaySince = state.awaySince ?? null
  if (error !== state.error || useSessionStore.getState().awaySince !== awaySince) {
    useSessionStore.setState({ error: state.error, awaySince })
  }
}

const teardown = () => {
  unsubscribe?.()
  unsubscribe = null
  const connection = useSessionStore.getState().connection
  useSessionStore.setState(EMPTY)
  void connection?.session.leave()
}

export const openConnection = (connection: Connection) => {
  teardown()
  lastRoom = ''
  lastGameTick = -1
  useSessionStore.setState({ ...EMPTY, connection })
  unsubscribe = connection.session.subscribe(receive)
}

export const closeConnection = () => {
  clearActiveGame()
  teardown()
}
