import { MATCH_PRESETS, type MatchPreset } from '../content/matchPresets'
import { terrainIndex } from '../content/terrains'
import type { Axial } from '../shared/hex'
import { offsetToAxial } from '../shared/hexMap'
import type { Order, RejectReason } from '../shared/orders'
import { createSimulation, type Simulation } from './simulation'
import type { DepositPlacement, GeneratedWorld } from './worldGenerator'

export const START: Axial = offsetToAxial(12, 14)

export const flatWorld = (deposits: DepositPlacement[] = [], starts: Axial[] = [START], size = 30): GeneratedWorld => ({
  map: { width: size, height: size, terrains: new Uint8Array(size * size).fill(terrainIndex('regolith')) },
  starts,
  deposits,
})

export const testPreset = (overrides: Partial<MatchPreset> = {}): MatchPreset => ({ ...MATCH_PRESETS[10], ...overrides })

export const at = (origin: Axial, q: number, r: number): Axial => ({ q: origin.q + q, r: origin.r + r })

export const makeSim = (world: GeneratedWorld = flatWorld(), preset: MatchPreset = testPreset()): Simulation =>
  createSimulation({ world, preset })

export const run = (sim: Simulation, ticks: number) => {
  for (let i = 0; i < ticks; i++) sim.step()
}

export const runUntil = (sim: Simulation, done: () => boolean, maxTicks = 2000) => {
  for (let i = 0; i < maxTicks && !done(); i++) sim.step()
  return done()
}

export const send = (sim: Simulation, order: Order) => {
  sim.enqueue(order)
  sim.step()
}

export const rejections = (sim: Simulation): RejectReason[] => sim.drainEvents().map((event) => event.reason)

export const campOf = (sim: Simulation, id = 0) => sim.snapshot().camps[id]!
export const buildingsOf = (sim: Simulation, kind: string) => sim.snapshot().buildings.filter((building) => building.kind === kind)
