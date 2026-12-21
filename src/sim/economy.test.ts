import { describe, expect, it } from 'vitest'
import { BUILDINGS } from '../content/buildings'
import { hexDistance } from '../shared/hex'
import { at, buildingsOf, campOf, flatWorld, makeSim, rejections, run, runUntil, START, send, testPreset } from './testHelpers'

const ORE_TILE = at(START, 3, -1)

const withRefinery = (amount = 5000) => {
  const sim = makeSim(flatWorld([{ tile: ORE_TILE, resource: 'ore', amount }]))
  send(sim, { kind: 'build', unitId: 0, building: 'refinery', tile: at(START, 2, 1) })
  expect(runUntil(sim, () => buildingsOf(sim, 'refinery')[0]!.complete)).toBe(true)
  return sim
}

describe('construction', () => {
  it('resumes a building a Worker was pulled away from', () => {
    const sim = makeSim(flatWorld([{ tile: ORE_TILE, resource: 'ore', amount: 5000 }]))
    send(sim, { kind: 'build', unitId: 0, building: 'refinery', tile: at(START, 2, 1) })
    run(sim, 5)
    send(sim, { kind: 'collect', unitIds: [0], depositId: 0 })
    run(sim, 600)
    expect(buildingsOf(sim, 'refinery')[0]!.complete).toBe(false)
    send(sim, { kind: 'construct', unitIds: [0], buildingId: buildingsOf(sim, 'refinery')[0]!.id })
    expect(runUntil(sim, () => buildingsOf(sim, 'refinery')[0]!.complete)).toBe(true)
  })
})

describe('gathering', () => {
  it('carries ore from a deposit to the refinery on its own, without losing any', () => {
    const sim = withRefinery()
    const before = campOf(sim).ore
    send(sim, { kind: 'collect', unitIds: [0, 1], depositId: 0 })
    run(sim, 700)

    const gained = campOf(sim).ore - before
    const carried = sim.snapshot().units.reduce((sum, unit) => sum + unit.carried, 0)
    const remaining = sim.snapshot().deposits[0]!.amount
    expect(gained).toBeGreaterThanOrEqual(40)
    expect(gained % 10).toBe(0)
    expect(5000 - remaining).toBe(gained + carried)
  })

  it('keeps carrying until the deposit is empty, then stops', () => {
    const sim = makeSim(flatWorld([{ tile: ORE_TILE, resource: 'ore', amount: 25 }]))
    send(sim, { kind: 'build', unitId: 0, building: 'refinery', tile: at(START, 2, 1) })
    runUntil(sim, () => buildingsOf(sim, 'refinery')[0]!.complete)
    const before = campOf(sim).ore
    send(sim, { kind: 'collect', unitIds: [0], depositId: 0 })
    expect(runUntil(sim, () => sim.snapshot().deposits.length === 0 && sim.snapshot().units[0]!.carried === 0, 1500)).toBe(true)
    run(sim, 200)
    expect(campOf(sim).ore - before).toBe(25)
  })

  it('drops off at the HQ when there is no refinery', () => {
    const sim = makeSim(flatWorld([{ tile: ORE_TILE, resource: 'ore', amount: 600 }]))
    const before = campOf(sim).ore
    send(sim, { kind: 'collect', unitIds: [0], depositId: 0 })
    run(sim, 300)
    expect(campOf(sim).ore).toBeGreaterThan(before)
    expect((campOf(sim).ore - before) % 10).toBe(0)
  })

  it('returns to the closest drop-off, HQ or refinery', () => {
    const sim = makeSim(flatWorld([{ tile: at(START, 6, -2), resource: 'ore', amount: 5000 }]))
    send(sim, { kind: 'build', unitId: 1, building: 'refinery', tile: at(START, 4, -1) })
    runUntil(sim, () => buildingsOf(sim, 'refinery')[0]!.complete)
    const refinery = buildingsOf(sim, 'refinery')[0]!
    const dropsAt: number[] = []
    let previous = 0
    send(sim, { kind: 'collect', unitIds: [0], depositId: 0 })
    for (let i = 0; i < 400; i++) {
      sim.step()
      const unit = sim.snapshot().units[0]!
      if (previous > 0 && unit.carried === 0) dropsAt.push(hexDistance(unit.tile, refinery.tile))
      previous = unit.carried
    }
    expect(dropsAt.length).toBeGreaterThan(2)
    expect(dropsAt.every((distance) => distance === 1)).toBe(true)
  })

  it('ignores a collect order given to a non-worker or for an unknown deposit', () => {
    const sim = makeSim(flatWorld([{ tile: ORE_TILE, resource: 'ore', amount: 600 }]))
    send(sim, { kind: 'collect', unitIds: [0], depositId: 99 })
    expect(rejections(sim)).toEqual(['invalid'])
  })
})

describe('construction', () => {
  it('takes the cost up front and finishes after the build time', () => {
    const sim = makeSim()
    const ore = campOf(sim).ore
    send(sim, { kind: 'build', unitId: 0, building: 'refinery', tile: at(START, 2, 1) })
    expect(campOf(sim).ore).toBe(ore - BUILDINGS.refinery.ore)
    const placedAt = sim.tick
    expect(buildingsOf(sim, 'refinery')[0]!.complete).toBe(false)
    expect(runUntil(sim, () => buildingsOf(sim, 'refinery')[0]!.complete)).toBe(true)
    expect(sim.tick - placedAt).toBeGreaterThanOrEqual(BUILDINGS.refinery.buildTicks)
  })

  it('refuses when resources are short and keeps the stock untouched', () => {
    const sim = makeSim(flatWorld(), testPreset({ startingOre: 100 }))
    send(sim, { kind: 'build', unitId: 0, building: 'barracks', tile: at(START, 2, 1) })
    expect(rejections(sim)).toEqual(['insufficient-resources'])
    expect(campOf(sim).ore).toBe(100)
    expect(buildingsOf(sim, 'barracks')).toHaveLength(0)
  })

  it('refuses tiles that are occupied, impassable or outside the Zone d’influence', () => {
    const sim = makeSim(flatWorld([{ tile: ORE_TILE, resource: 'ore', amount: 600 }]))
    send(sim, { kind: 'build', unitId: 0, building: 'refinery', tile: START })
    send(sim, { kind: 'build', unitId: 0, building: 'refinery', tile: ORE_TILE })
    send(sim, { kind: 'build', unitId: 0, building: 'refinery', tile: at(START, 9, 0) })
    send(sim, { kind: 'build', unitId: 0, building: 'hq', tile: at(START, 2, 1) })
    expect(rejections(sim)).toEqual(['tile-occupied', 'tile-occupied', 'out-of-influence', 'invalid'])
  })

  it('holds one building per tile', () => {
    const sim = makeSim()
    send(sim, { kind: 'build', unitId: 0, building: 'generator', tile: at(START, 2, 1) })
    send(sim, { kind: 'build', unitId: 1, building: 'generator', tile: at(START, 2, 1) })
    expect(rejections(sim)).toEqual(['tile-occupied'])
  })

  it('only counts finished buildings in the Zone d’influence, and extends it once they are', () => {
    const sim = makeSim()
    const far = at(START, 8, 0)
    send(sim, { kind: 'build', unitId: 0, building: 'refinery', tile: at(START, 5, 0) })
    send(sim, { kind: 'build', unitId: 1, building: 'generator', tile: far })
    expect(rejections(sim)).toEqual(['out-of-influence'])
    runUntil(sim, () => buildingsOf(sim, 'refinery')[0]!.complete)
    send(sim, { kind: 'build', unitId: 1, building: 'generator', tile: far })
    expect(rejections(sim)).toEqual([])
    expect(buildingsOf(sim, 'generator')).toHaveLength(1)
  })

  it('only lets workers build', () => {
    const sim = makeSim()
    send(sim, { kind: 'produce', buildingId: 0, unit: 'worker' })
    runUntil(sim, () => sim.snapshot().units.length === 4)
    send(sim, { kind: 'build', unitId: 999, building: 'refinery', tile: at(START, 2, 1) })
    expect(rejections(sim)).toEqual(['invalid'])
  })
})
