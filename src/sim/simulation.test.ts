import { describe, expect, it } from 'vitest'
import { CELESTIAL_BODIES } from '../content/celestialBodies'
import { hexDistance } from '../shared/hex'
import { mapCenter, tileIndex } from '../shared/hexMap'
import type { Order } from '../shared/orders'
import { generateMap } from './mapGenerator'
import { createSimulation, type Simulation, TICKS_PER_MOVE_COST } from './simulation'

const SEED = 20260101

const makeSimulation = (seed = SEED, unitCount = 6): Simulation => {
  const map = generateMap({ seed, body: CELESTIAL_BODIES[0], width: 40, height: 40 })
  return createSimulation({ seed, map, unitCount })
}

const moveAll = (sim: Simulation, dq: number, dr: number): Order => {
  const center = mapCenter(sim.map)
  return { kind: 'move', unitIds: sim.snapshot().units.map((unit) => unit.id), target: { q: center.q + dq, r: center.r + dr } }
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

describe('simulation', () => {
  it('spawns the requested number of units on distinct walkable tiles', () => {
    const { units } = makeSimulation().snapshot()
    expect(units).toHaveLength(6)
    expect(new Set(units.map((unit) => `${unit.tile.q},${unit.tile.r}`)).size).toBe(6)
  })

  it('applies an order on the tick after it was enqueued', () => {
    const sim = makeSimulation()
    run(sim, 3)
    sim.enqueue(moveAll(sim, 6, 0))
    expect(sim.orderLog).toHaveLength(0)
    sim.step()
    expect(sim.orderLog.map((entry) => entry.tick)).toEqual([4])
    expect(sim.snapshot().units.some((unit) => unit.next)).toBe(true)
  })

  it('moves units to distinct tiles near the target', () => {
    const sim = makeSimulation()
    const order = moveAll(sim, 5, 0)
    run(sim, 400, { 0: order })
    const { units } = sim.snapshot()
    const tiles = new Set(units.map((unit) => `${unit.tile.q},${unit.tile.r}`))
    expect(tiles.size).toBe(units.length)
    for (const unit of units) {
      expect(unit.next).toBeNull()
      expect(hexDistance(unit.tile, order.kind === 'move' ? order.target : unit.tile)).toBeLessThanOrEqual(2)
    }
  })

  it('never lets two units share a tile or a reservation', () => {
    const sim = makeSimulation(SEED, 10)
    const orders = { 0: moveAll(sim, 7, 3), 40: moveAll(sim, -6, -2), 90: moveAll(sim, 0, 0) }
    for (let i = 0; i < 300; i++) {
      if (orders[sim.tick as 0 | 40 | 90]) sim.enqueue(orders[sim.tick as 0 | 40 | 90])
      sim.step()
      const held = sim.snapshot().units.flatMap((unit) => [unit.tile, ...(unit.next ? [unit.next] : [])])
      const keys = held.map((tile) => tileIndex(sim.map, tile))
      expect(new Set(keys).size).toBe(keys.length)
    }
  })

  it('takes at least one tick per move cost unit to cross a tile', () => {
    const sim = makeSimulation(SEED, 1)
    const unit = sim.snapshot().units[0]!
    sim.enqueue({ kind: 'move', unitIds: [0], target: { q: unit.tile.q + 1, r: unit.tile.r } })
    sim.step()
    expect(sim.snapshot().units[0]!.duration).toBeGreaterThanOrEqual(TICKS_PER_MOVE_COST)
  })

  it('ignores orders for unknown units', () => {
    const sim = makeSimulation()
    const before = sim.hash()
    sim.enqueue({ kind: 'move', unitIds: [999], target: mapCenter(sim.map) })
    sim.step()
    expect(sim.snapshot().units.every((unit) => unit.next === null)).toBe(true)
    expect(sim.hash()).not.toBe(before)
  })
})

describe('determinism', () => {
  const script = (sim: Simulation): Record<number, Order> => ({
    5: moveAll(sim, 8, 4),
    60: moveAll(sim, -7, 1),
    130: moveAll(sim, 2, -6),
  })

  it('gives the same state hash at every tick for the same seed and orders', () => {
    const a = makeSimulation()
    const b = makeSimulation()
    expect(run(a, 300, script(a))).toEqual(run(b, 300, script(b)))
  })

  it('differs for a different seed', () => {
    const a = makeSimulation(1)
    const b = makeSimulation(2)
    expect(run(a, 50, script(a)).at(-1)).not.toBe(run(b, 50, script(b)).at(-1))
  })

  it('replays from the order log to the same final hash', () => {
    const original = makeSimulation()
    run(original, 300, script(original))

    const replay = makeSimulation()
    for (let i = 0; i < 300; i++) {
      for (const entry of original.orderLog.filter((logged) => logged.tick === replay.tick + 1)) replay.enqueue(entry.order)
      replay.step()
    }
    expect(replay.hash()).toBe(original.hash())
  })
})
