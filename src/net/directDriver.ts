import { MATCH_PRESETS } from '../content/matchPresets'
import type { SimDriver, SimFrame } from '../shared/simDriver'
import { replayOrders } from '../sim/replay'
import { createSimulation, type Simulation } from '../sim/simulation'

export interface DirectDriver extends SimDriver {
  simulation: Simulation | null
  advance(ticks: number): void
  // Steps many Ticks and reports only the last one, for tests that need a game to run to its end.
  fastForward(ticks: number): void
}

// Runs the simulation on the calling thread, one Tick per call, so tests and replays need no Worker or timer.
export const createDirectDriver = (onFrame: (frame: SimFrame) => void): DirectDriver => {
  let reported = 0
  const driver: DirectDriver = {
    simulation: null,
    start: ({ world, camps, duration, replay }) => {
      const sim = createSimulation({ world, camps, preset: MATCH_PRESETS[duration] })
      replayOrders(sim, replay.orders, replay.untilTick)
      sim.drainEvents()
      reported = sim.orderLog.length
      driver.simulation = sim
      onFrame({ snapshot: sim.snapshot(), events: [], applied: [], hash: sim.hash() })
    },
    enqueue: (order, camp) => driver.simulation?.enqueue(order, camp),
    advance: (ticks) => {
      const sim = driver.simulation
      if (!sim) return
      for (let i = 0; i < ticks; i++) {
        sim.step()
        const applied = sim.orderLog.slice(reported)
        reported = sim.orderLog.length
        onFrame({ snapshot: sim.snapshot(), events: sim.drainEvents(), applied, hash: sim.hash() })
      }
    },
    fastForward: (ticks) => {
      const sim = driver.simulation
      if (!sim) return
      for (let i = 0; i < ticks; i++) sim.step()
      const applied = sim.orderLog.slice(reported)
      reported = sim.orderLog.length
      onFrame({ snapshot: sim.snapshot(), events: sim.drainEvents(), applied, hash: sim.hash() })
    },
    dispose: () => {
      driver.simulation = null
    },
  }
  return driver
}
