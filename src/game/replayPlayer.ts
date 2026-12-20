import { snapshotFor } from '../net/visibility'
import { TICK_DURATION_MS } from '../shared/constants'
import type { ReplayRecord } from '../shared/replay'
import type { Snapshot } from '../shared/snapshot'
import { createReplaySimulation, indexOrders, stepReplay } from '../sim/replay'
import { emitFrame } from './sessionStore'

export const REPLAY_SPEEDS = [1, 2, 4] as const
export type ReplaySpeed = (typeof REPLAY_SPEEDS)[number]

export type ReplayIntegrity = 'pending' | 'match' | 'drift'

export interface ReplayStatus {
  tick: number
  endTick: number
  speed: ReplaySpeed
  paused: boolean
  finished: boolean
  integrity: ReplayIntegrity
}

export interface ReplayPlayer {
  preview: Snapshot
  setSpeed(speed: ReplaySpeed): void
  togglePause(): void
  dispose(): void
}

const POLL_MS = 25
const MAX_STEPS_PER_POLL = 16

// Plays a Replay on the main thread, as a Spectateur with the whole map visible; the camera stays free.
export const startReplayPlayer = (record: ReplayRecord, onStatus: (status: ReplayStatus) => void): ReplayPlayer => {
  const sim = createReplaySimulation(record)
  const byTick = indexOrders(record.orders)
  const status: ReplayStatus = { tick: 0, endTick: record.endTick, speed: 1, paused: false, finished: false, integrity: 'pending' }
  const view = () => snapshotFor(sim.snapshot(), { kind: 'full' }, sim.map)
  let accumulator = 0
  let last = performance.now()

  const publish = () => {
    status.tick = sim.tick
    onStatus({ ...status })
  }

  const finish = () => {
    status.finished = true
    status.integrity = sim.hash() === record.finalHash ? 'match' : 'drift'
  }

  const timer = setInterval(() => {
    const now = performance.now()
    accumulator += (now - last) * status.speed
    last = now
    if (status.paused || status.finished) {
      accumulator = 0
      return
    }
    let steps = 0
    while (accumulator >= TICK_DURATION_MS && steps < MAX_STEPS_PER_POLL && sim.tick < record.endTick) {
      stepReplay(sim, byTick)
      accumulator -= TICK_DURATION_MS
      steps += 1
    }
    if (steps === 0) return
    if (sim.tick >= record.endTick) finish()
    emitFrame({ game: view(), events: [], receivedAt: performance.now() })
    publish()
  }, POLL_MS)

  return {
    preview: view(),
    setSpeed: (speed) => {
      status.speed = speed
      publish()
    },
    togglePause: () => {
      status.paused = !status.paused
      publish()
    },
    dispose: () => clearInterval(timer),
  }
}
