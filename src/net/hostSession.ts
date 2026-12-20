import type { Seat } from '@micoli/p2p-game'
import type { MatchSave, RoomAction } from '../shared/lobby'
import type { Order } from '../shared/orders'
import { HOST_ID, type HostMatch } from './hostMatch'
import type { Arrival } from './protocol'
import { SendRate } from './sendRate'
import type { Message, NetSession, SessionState, Transport } from './session'

export const HOST_TICK_MS = 100
const PERSIST_EVERY_MS = 10_000
const PERSIST_GAP_MS = 1000
const PING_EVERY_MS = 2000
const REANNOUNCE_EVERY_MS = 2500

export interface Persisted {
  save: MatchSave
  seats: [string, Seat][]
  joined: number
}

export interface HostSessionDeps {
  match: HostMatch
  // Runs the callback every interval and returns a stop function; a Worker timer in the browser, so a hidden tab keeps hosting.
  schedule: (intervalMs: number, tick: () => void) => () => void
  now: () => number
  persist?: (state: Persisted) => void
}

export interface HostStart {
  hostToken: string
  seats?: [string, Seat][]
  joined?: number
}

interface Pipe {
  rate: SendRate
  inFlight: boolean
  pingedAt: number
}

export class HostSession implements NetSession {
  readonly isHost = true
  private readonly guests = new Map<string, string>()
  private readonly seats = new Map<string, Seat>()
  private readonly listeners = new Set<(state: SessionState) => void>()
  private readonly pipes = new Map<string, Pipe>()
  private readonly sent = new Map<string, string>()
  private readonly replayed = new Set<string>()
  private readonly stop: () => void
  private joined: number
  private persistedRevision = -1
  private persistedAt = 0
  private announcedAt = 0
  private readonly restored: boolean

  constructor(
    private readonly transport: Transport,
    start: HostStart,
    private readonly deps: HostSessionDeps,
  ) {
    this.restored = start.seats !== undefined
    this.joined = start.joined ?? 0
    for (const [token, seat] of start.seats ?? []) this.seats.set(token, seat)
    this.seats.set(start.hostToken, { id: HOST_ID, name: deps.match.nameOf(HOST_ID) ?? HOST_ID })
    transport.listen({
      peerJoin: (peerId) => void transport.send(this.announcement(), peerId),
      peerLeave: (peerId) => this.drop(peerId),
      message: (message, from) => this.receive(message, from),
    })
    if (this.restored) void transport.send(this.announcement())
    const unwatch = deps.match.onFrame(() => this.emit())
    const unschedule = deps.schedule(HOST_TICK_MS, () => this.tick())
    this.stop = () => {
      unwatch()
      unschedule()
    }
  }

  subscribe(listener: (state: SessionState) => void) {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  sendOrder(order: Order) {
    this.deps.match.submitOrder(HOST_ID, order)
  }

  act(action: RoomAction) {
    this.deps.match.act(HOST_ID, action)
  }

  async leave() {
    this.stop()
    this.deps.match.dispose()
    await this.transport.leave()
  }

  get match() {
    return this.deps.match
  }

  // The Lien de reprise of a Joueur is their token; the Hôte hands it out to the owner only.
  tokenOf(playerId: string) {
    for (const [token, seat] of this.seats) if (seat.id === playerId) return token
    return undefined
  }

  private announcement(): Message {
    return { type: 'host', epoch: 0, playerId: HOST_ID }
  }

  private receive(message: Message, from: string) {
    if (message.type === 'join') return this.join(from, message)
    const id = this.guests.get(from)
    if (!id) return
    if (message.type === 'input') return this.deps.match.submitOrder(id, message.input)
    if (message.type === 'action') this.actAs(id, message.action)
  }

  private actAs(id: string, action: RoomAction) {
    this.deps.match.act(id, action)
    const name = this.deps.match.nameOf(id)
    if (!name) return
    for (const seat of this.seats.values()) if (seat.id === id) seat.name = name
  }

  private join(peerId: string, arrival: Arrival) {
    if (this.guests.has(peerId)) return
    const { match } = this.deps
    const seat = this.seats.get(arrival.token)
    if (seat?.id === HOST_ID) return
    if (seat && match.has(seat.id)) return this.reseat(peerId, seat.id)
    const name = seat?.name ?? String(arrival.name)
    const id = `player-${++this.joined}`
    match.join(id, name)
    this.seats.set(arrival.token, { id, name: match.nameOf(id) ?? name })
    this.guests.set(peerId, id)
  }

  private reseat(peerId: string, id: string) {
    for (const [peer, seated] of this.guests) {
      if (seated !== id) continue
      this.forget(peer)
      void this.transport.send({ type: 'replaced' }, peer)
    }
    this.guests.set(peerId, id)
    this.deps.match.connect(id)
  }

  private drop(peerId: string) {
    const id = this.guests.get(peerId)
    if (!id) return
    this.forget(peerId)
    this.deps.match.disconnect(id)
  }

  private forget(peerId: string) {
    this.guests.delete(peerId)
    this.sent.delete(peerId)
    this.replayed.delete(peerId)
    this.pipes.delete(peerId)
  }

  private tick() {
    const { match } = this.deps
    match.update()
    const now = this.deps.now()
    this.reannounce(now)
    for (const [peerId, id] of this.guests) this.publish(peerId, id)
    this.persist(now)
    this.emit()
  }

  // The Hôte sees every Tick the moment it is simulated, not on the next network tick.
  private emit() {
    const snapshot = this.deps.match.snapshotFor(HOST_ID)
    for (const listener of this.listeners) listener({ snapshot, error: null })
  }

  // A guest that kept its connection to a dead Hôte never sees the new one join, so a resumed Hôte keeps calling until all are back.
  private reannounce(now: number) {
    if (!this.restored || now - this.announcedAt < REANNOUNCE_EVERY_MS) return
    this.announcedAt = now
    const seated = new Set(this.guests.values())
    const absent = [...this.seats.values()].some((seat) => seat.id !== HOST_ID && this.deps.match.has(seat.id) && !seated.has(seat.id))
    if (absent) void this.transport.send(this.announcement())
  }

  private pipeTo(peerId: string) {
    let pipe = this.pipes.get(peerId)
    if (!pipe) {
      pipe = { rate: new SendRate(), inFlight: false, pingedAt: performance.now() }
      this.pipes.set(peerId, pipe)
    }
    return pipe
  }

  private measure(pipe: Pipe, peerId: string) {
    const now = performance.now()
    if (!this.transport.ping || now - pipe.pingedAt < PING_EVERY_MS) return
    pipe.pingedAt = now
    void this.transport.ping(peerId).then(
      (ms) => pipe.rate.roundTrip(ms),
      () => {},
    )
  }

  private publish(peerId: string, id: string) {
    const pipe = this.pipeTo(peerId)
    this.measure(pipe, peerId)
    const now = performance.now()
    if (!pipe.rate.isDue(now)) return
    if (pipe.inFlight) return pipe.rate.held()
    const snapshot = this.deps.match.snapshotFor(id)
    const { replay } = this.deps.match
    if (replay && !this.replayed.has(peerId)) snapshot.replay = replay
    const message: Message = { type: 'snapshot', snapshot, successor: null }
    const serialized = JSON.stringify(message)
    if (this.sent.get(peerId) === serialized) return
    this.sent.set(peerId, serialized)
    if (snapshot.replay) this.replayed.add(peerId)
    pipe.rate.markSent(now)
    const delivery = this.transport.send(message, peerId)
    if (!(delivery instanceof Promise)) return
    pipe.inFlight = true
    void delivery.finally(() => {
      pipe.inFlight = false
      pipe.rate.delivered()
    })
  }

  private persist(now: number) {
    const { persist, match } = this.deps
    if (!persist) return
    const age = now - this.persistedAt
    const eventful = match.revision !== this.persistedRevision && age >= PERSIST_GAP_MS
    if (!eventful && age < PERSIST_EVERY_MS) return
    this.persistedRevision = match.revision
    this.persistedAt = now
    persist({ save: match.save(), seats: [...this.seats], joined: this.joined })
  }
}
