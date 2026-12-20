import { describe, expect, it } from 'vitest'
import { CELESTIAL_BODIES } from '../content/celestialBodies'
import { MATCH_PRESETS } from '../content/matchPresets'
import { UNITS } from '../content/units'
import { hexDistance } from '../shared/hex'
import { mapCenter, tileIndex } from '../shared/hexMap'
import type { Order } from '../shared/orders'
import { createSimulation, type Simulation } from './simulation'
import { at } from './testHelpers'
import { generateWorld } from './worldGenerator'

const SEED = 20260101

const makeSimulation = (seed = SEED, campCount = 2): Simulation => {
  const world = generateWorld({ seed, body: CELESTIAL_BODIES[0], campCount, duration: 10 })
  return createSimulation({ world, preset: MATCH_PRESETS[10] })
}

const run = (sim: Simulation, ticks: number, orders: Record<number, Order> = {}) => {
  const hashes: number[] = []
  for (let i = 0; i < ticks; i++) {
    const order = orders[sim.tick]
    if (order) sim.enqueue(order)
    sim.step()
    hashes.push(sim.hash())
  }
  return hashes
}

const workersOf = (sim: Simulation, camp = 0) =>
  sim
    .snapshot()
    .units.filter((unit) => unit.camp === camp)
    .map((unit) => unit.id)

describe('simulation', () => {
  it('starts every Camp with an HQ, workers and the preset resources', () => {
    const snapshot = makeSimulation().snapshot()
    expect(snapshot.buildings.map((building) => [building.camp, building.kind, building.complete])).toEqual([
      [0, 'hq', true],
      [1, 'hq', true],
    ])
    expect(snapshot.units).toHaveLength(2 * MATCH_PRESETS[10].startingWorkers)
    expect(snapshot.camps.map((camp) => camp.ore)).toEqual([MATCH_PRESETS[10].startingOre, MATCH_PRESETS[10].startingOre])
  })

  it('applies an order on the tick after it was enqueued', () => {
    const sim = makeSimulation()
    run(sim, 3)
    sim.enqueue({ kind: 'move', unitIds: workersOf(sim), target: mapCenter(sim.map) })
    expect(sim.orderLog).toHaveLength(0)
    sim.step()
    expect(sim.orderLog.map((entry) => entry.tick)).toEqual([4])
    expect(sim.snapshot().units.some((unit) => unit.next)).toBe(true)
  })

  it('moves units to distinct tiles near the target and never stacks them', () => {
    const sim = makeSimulation()
    const target = at(mapCenter(sim.map), 0, 0)
    sim.enqueue({ kind: 'move', unitIds: workersOf(sim, 0), target })
    for (let i = 0; i < 400; i++) {
      sim.step()
      const held = sim.snapshot().units.flatMap((unit) => [unit.tile, ...(unit.next ? [unit.next] : [])])
      const keys = held.map((tile) => tileIndex(sim.map, tile))
      expect(new Set(keys).size).toBe(keys.length)
    }
    for (const unit of sim.snapshot().units.filter((candidate) => candidate.camp === 0)) {
      expect(unit.next).toBeNull()
      expect(hexDistance(unit.tile, target)).toBeLessThanOrEqual(2)
    }
  })

  it('takes at least the unit’s move time per tile', () => {
    const sim = makeSimulation()
    const unit = sim.snapshot().units[0]!
    sim.enqueue({ kind: 'move', unitIds: [unit.id], target: at(unit.tile, 0, 3) })
    sim.step()
    expect(sim.snapshot().units[0]!.duration).toBeGreaterThanOrEqual(UNITS.worker.moveTicksPerCost)
  })

  it('does not let units walk through buildings or Gisements', () => {
    const sim = makeSimulation()
    const blocked = new Set([...sim.snapshot().buildings, ...sim.snapshot().deposits].map((entry) => tileIndex(sim.map, entry.tile)))
    sim.enqueue({ kind: 'move', unitIds: workersOf(sim), target: mapCenter(sim.map) })
    for (let i = 0; i < 300; i++) {
      sim.step()
      for (const unit of sim.snapshot().units) expect(blocked.has(tileIndex(sim.map, unit.tile))).toBe(false)
    }
  })

  it('reports an order for an unknown unit', () => {
    const sim = makeSimulation()
    sim.enqueue({ kind: 'move', unitIds: [999], target: mapCenter(sim.map) })
    sim.step()
    expect(sim.drainEvents().map((event) => event.reason)).toEqual(['invalid'])
    expect(sim.drainEvents()).toEqual([])
  })
})

describe('determinism', () => {
  const script = (sim: Simulation): Record<number, Order> => {
    const hq = sim.snapshot().buildings[0]!
    const worker = workersOf(sim)
    const ore = sim.snapshot().deposits.find((deposit) => hexDistance(deposit.tile, hq.tile) <= 4)!
    return {
      2: { kind: 'build', unitId: worker[0]!, building: 'refinery', tile: at(hq.tile, 2, 1) },
      4: { kind: 'build', unitId: worker[1]!, building: 'barracks', tile: at(hq.tile, -2, 1) },
      6: { kind: 'produce', buildingId: hq.id, unit: 'worker' },
      200: { kind: 'collect', unitIds: worker, depositId: ore.id },
      230: { kind: 'produce', buildingId: 2, unit: 'infantry' },
      232: { kind: 'rally', buildingId: 2, tile: at(hq.tile, 4, 4) },
      400: { kind: 'move', unitIds: [worker[2]!], target: mapCenter(sim.map) },
    }
  }

  it('gives the same state hash at every tick for the same Seed and orders', () => {
    const a = makeSimulation()
    const b = makeSimulation()
    expect(run(a, 700, script(a))).toEqual(run(b, 700, script(b)))
  })

  it('actually builds, gathers and produces during the script', () => {
    const sim = makeSimulation()
    run(sim, 700, script(sim))
    const snapshot = sim.snapshot()
    expect(snapshot.buildings.filter((building) => building.camp === 0 && building.complete).map((building) => building.kind)).toEqual(
      expect.arrayContaining(['hq', 'refinery', 'barracks']),
    )
    expect(snapshot.units.filter((unit) => unit.camp === 0).length).toBeGreaterThan(MATCH_PRESETS[10].startingWorkers)
  })

  it('differs for a different Seed', () => {
    const a = makeSimulation(1)
    const b = makeSimulation(2)
    expect(run(a, 50).at(-1)).not.toBe(run(b, 50).at(-1))
  })

  it('replays from the order log to the same final hash', () => {
    const original = makeSimulation()
    run(original, 700, script(original))

    const replay = makeSimulation()
    for (let i = 0; i < 700; i++) {
      for (const entry of original.orderLog.filter((logged) => logged.tick === replay.tick + 1)) replay.enqueue(entry.order)
      replay.step()
    }
    expect(replay.hash()).toBe(original.hash())
  })
})
