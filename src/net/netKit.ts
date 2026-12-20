import { LocalHub } from '@micoli/p2p-game'
import { vi } from 'vitest'
import type { Order } from '../shared/orders'
import type { ReplayRecord } from '../shared/replay'
import { createDirectDriver, type DirectDriver } from './directDriver'
import { GuestSession } from './guestSession'
import { HostMatch, type HostMatchDeps } from './hostMatch'
import { HostSession, type Persisted } from './hostSession'
import type { GameProtocol } from './protocol'
import type { SessionState } from './session'

export const TICK_MS = 100

export interface Guest {
  peerId: string
  session: GuestSession
  state: { current: SessionState }
}

// An in-memory network with a manual clock: no WebRTC, no Worker, no real timers.
export const createTestNetwork = () => {
  const hub = new LocalHub<GameProtocol>()
  const clock = { now: 0 }
  const tickers = new Set<() => void>()
  const drivers: DirectDriver[] = []
  const persisted: Persisted[] = []
  const replays: ReplayRecord[] = []
  const guestReplays: ReplayRecord[] = []
  const deps: HostMatchDeps = {
    createDriver: (onFrame) => {
      const driver = createDirectDriver(onFrame)
      drivers.push(driver)
      return driver
    },
    now: () => clock.now,
    randomSeed: () => 1234,
    onReplay: (record) => void replays.push(record),
  }
  const schedule = (_: number, tick: () => void) => {
    tickers.add(tick)
    return () => void tickers.delete(tick)
  }

  const step = (hostTicks = 1) => {
    for (let i = 0; i < hostTicks; i++) {
      clock.now += TICK_MS
      vi.advanceTimersByTime(TICK_MS)
      for (const tick of [...tickers]) tick()
      vi.advanceTimersByTime(1)
    }
  }

  const startHost = (
    name = 'Host',
    match = HostMatch.create(deps, name),
    start: ConstructorParameters<typeof HostSession>[1] = { hostToken: 'host-token' },
  ) => {
    const session = new HostSession(hub.connect('host'), start, {
      match,
      schedule,
      now: deps.now,
      persist: (state) => void persisted.push(state),
    })
    return { session, match }
  }

  const joinAs = (peerId: string, token: string, name = 'Guest'): Guest => {
    const session = new GuestSession(hub.connect(peerId), { name, token }, deps.now, (record) => void guestReplays.push(record))
    const state = { current: { snapshot: null, error: null } as SessionState }
    session.subscribe((next) => (state.current = next))
    return { peerId, session, state }
  }

  const advanceGame = (ticks: number) => {
    for (const driver of drivers) driver.advance(ticks)
  }

  const order = (unitIds: number[]): Order => ({ kind: 'move', unitIds, target: { q: 20, r: 20 } })

  const fastForward = (ticks: number) => {
    for (const driver of drivers) driver.fastForward(ticks)
  }

  return { hub, clock, fastForward, deps, drivers, persisted, replays, guestReplays, step, startHost, joinAs, advanceGame, order }
}

export const lobbyOf = (guest: Guest) => guest.state.current.snapshot!.room
export const selfOf = (guest: Guest) => lobbyOf(guest).players.find((player) => player.id === guest.state.current.snapshot!.selfId)!
