import type { RoomAction } from '../shared/lobby'
import type { Order } from '../shared/orders'
import type { ReplayRecord } from '../shared/replay'
import type { Arrival } from './protocol'
import type { NetSession, SessionState, Transport } from './session'

export class GuestSession implements NetSession {
  readonly isHost = false
  private hostId: string | null = null
  private awaySince: number | undefined
  private state: SessionState = { snapshot: null, error: null }
  private readonly listeners = new Set<(state: SessionState) => void>()

  constructor(
    private readonly transport: Transport,
    arrival: Arrival,
    private readonly now: () => number = Date.now,
    private readonly onReplay?: (record: ReplayRecord) => void,
  ) {
    transport.listen({
      peerJoin: () => {},
      peerLeave: (peerId) => {
        if (peerId === this.hostId) this.hostLost()
      },
      message: (message, from) => {
        if (message.type === 'host') {
          this.hostId = from
          this.awaySince = undefined
          if (this.state.error === 'hostAway') this.publish({ ...this.state, error: null })
          void transport.send({ type: 'join', ...arrival }, from)
          return
        }
        if (from !== this.hostId) return
        if (message.type === 'replaced') return this.publish({ snapshot: null, error: 'replaced' })
        if (message.type !== 'snapshot') return
        const { replay, ...snapshot } = message.snapshot
        if (replay) this.onReplay?.(replay)
        this.publish({ snapshot, error: null })
      },
    })
  }

  subscribe(listener: (state: SessionState) => void) {
    this.listeners.add(listener)
    listener(this.state)
    return () => void this.listeners.delete(listener)
  }

  sendOrder(order: Order) {
    if (this.hostId) void this.transport.send({ type: 'input', input: order }, this.hostId)
  }

  act(action: RoomAction) {
    if (this.hostId) void this.transport.send({ type: 'action', action }, this.hostId)
  }

  leave() {
    return this.transport.leave()
  }

  // The game stays frozen on its last Instantané, with a counter, until the Hôte comes back with the same code.
  private hostLost() {
    this.hostId = null
    this.awaySince ??= this.now()
    this.publish({ ...this.state, error: 'hostAway' })
  }

  private publish(state: SessionState) {
    this.state = { ...state, awaySince: this.awaySince }
    for (const listener of this.listeners) listener(this.state)
  }
}
