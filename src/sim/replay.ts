import type { TimedOrder } from '../shared/orders'
import type { Simulation } from './simulation'

export const replayOrders = (sim: Simulation, log: readonly TimedOrder[], untilTick: number) => {
  while (sim.tick < untilTick) {
    for (const entry of log) {
      if (entry.tick === sim.tick + 1) sim.enqueue(entry.order, entry.camp)
    }
    sim.step()
  }
}
