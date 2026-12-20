import { MATCH_PRESETS, type MatchPreset } from '../content/matchPresets'
import { terrainIndex } from '../content/terrains'
import type { UnitId } from '../content/units'
import type { Axial } from '../shared/hex'
import { offsetToAxial, tileIndex } from '../shared/hexMap'
import type { Order, RejectReason } from '../shared/orders'
import { spawnUnit } from './production'
import { type CampSetup, createWorldState } from './setup'
import { createSimulation, type Simulation, stepWorld } from './simulation'
import { updateVision } from './vision'
import type { World } from './world'
import type { DepositPlacement, GeneratedWorld } from './worldGenerator'

export const START: Axial = offsetToAxial(12, 14)

export const flatWorld = (deposits: DepositPlacement[] = [], starts: Axial[] = [START], size = 30): GeneratedWorld => ({
  map: { width: size, height: size, terrains: new Uint8Array(size * size).fill(terrainIndex('regolith')) },
  starts,
  deposits,
  hazards: [],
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

export const ARENA_STARTS: Axial[] = [offsetToAxial(4, 4), offsetToAxial(35, 35)]
export const ARENA_CENTER: Axial = offsetToAxial(20, 20)

export interface ArenaOptions {
  camps?: CampSetup[]
  preset?: MatchPreset
  size?: number
}

// A 40x40 flat map with the two HQs in opposite corners, so fights in the middle never touch a base.
export const makeArena = ({ camps, preset = testPreset(), size = 40 }: ArenaOptions = {}) => {
  const world = createWorldState(flatWorld([], ARENA_STARTS, size), preset, camps)
  const spawn = (camp: number, kind: UnitId, tile: Axial) => {
    const unit = spawnUnit(world, camp, kind, tile)
    updateVision(world)
    return unit
  }
  const tick = (ticks = 1, orders: { order: Order; camp: number }[] = []) => {
    for (let i = 0; i < ticks; i++) stepWorld(world, i === 0 ? orders : [])
  }
  return { world, spawn, tick }
}

export const setTerrain = (world: World, tile: Axial, kind: Parameters<typeof terrainIndex>[0]) => {
  world.map.terrains[tileIndex(world.map, tile)] = terrainIndex(kind)
}
