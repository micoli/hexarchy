import { MATCH_PRESETS } from '../content/matchPresets'
import type { TimedOrder } from '../shared/orders'
import type { ReplayRecord } from '../shared/replay'
import { generateMatchWorld } from './matchWorld'
import { createSimulation, type Simulation } from './simulation'

export const replayOrders = (sim: Simulation, log: readonly TimedOrder[], untilTick: number) => {
  while (sim.tick < untilTick) {
    for (const entry of log) {
      if (entry.tick === sim.tick + 1) sim.enqueue(entry.order, entry.camp)
    }
    sim.step()
  }
}

export const createReplaySimulation = (record: ReplayRecord): Simulation =>
  createSimulation({
    world: generateMatchWorld({ seed: record.seed, bodyId: record.bodyId, duration: record.duration }, record.camps.length),
    preset: MATCH_PRESETS[record.duration],
    camps: record.camps.map(({ factionId, bot }) => ({ factionId, bot })),
  })

// Orders are indexed by Tick once, so a long replay does not rescan its whole log at every step.
export const indexOrders = (orders: readonly TimedOrder[]) => {
  const byTick = new Map<number, TimedOrder[]>()
  for (const entry of orders) byTick.set(entry.tick, [...(byTick.get(entry.tick) ?? []), entry])
  return byTick
}

export const stepReplay = (sim: Simulation, byTick: ReadonlyMap<number, readonly TimedOrder[]>) => {
  for (const entry of byTick.get(sim.tick + 1) ?? []) sim.enqueue(entry.order, entry.camp)
  sim.step()
}

export interface ReplayVerdict {
  tick: number
  hash: number
  matches: boolean
}

// Plays the whole record headlessly and compares the final state hash with the recorded one.
export const verifyReplay = (record: ReplayRecord): ReplayVerdict => {
  const sim = createReplaySimulation(record)
  const byTick = indexOrders(record.orders)
  // A drifted game may end early, where the simulation stops advancing.
  for (let before = -1; sim.tick < record.endTick && sim.tick !== before; ) {
    before = sim.tick
    stepReplay(sim, byTick)
  }
  const hash = sim.hash()
  return { tick: sim.tick, hash, matches: hash === record.finalHash }
}
