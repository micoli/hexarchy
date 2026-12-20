import { describe, expect, it } from 'vitest'
import { RULES } from '../content/rules'
import { UNITS } from '../content/units'
import { hexDistance } from '../shared/hex'
import { at, buildingsOf, campOf, flatWorld, makeSim, rejections, run, runUntil, START, send, testPreset } from './testHelpers'

const RICH = testPreset({ startingOre: 5000 })

const withBarracks = (preset = RICH) => {
  const sim = makeSim(flatWorld(), preset)
  send(sim, { kind: 'build', unitId: 0, building: 'barracks', tile: at(START, 2, 1) })
  expect(runUntil(sim, () => buildingsOf(sim, 'barracks')[0]!.complete)).toBe(true)
  return { sim, barracks: buildingsOf(sim, 'barracks')[0]! }
}

describe('production', () => {
  it('trains a unit after its production time and charges it up front', () => {
    const sim = makeSim(flatWorld(), RICH)
    const ore = campOf(sim).ore
    const queuedAt = sim.tick
    send(sim, { kind: 'produce', buildingId: 0, unit: 'worker' })
    expect(campOf(sim).ore).toBe(ore - UNITS.worker.ore)
    expect(runUntil(sim, () => sim.snapshot().units.length === 4)).toBe(true)
    expect(sim.tick - queuedAt).toBeGreaterThanOrEqual(UNITS.worker.produceTicks)
  })

  it('holds at most five orders per building', () => {
    const sim = makeSim(flatWorld(), RICH)
    for (let i = 0; i < RULES.productionQueueSize + 1; i++) send(sim, { kind: 'produce', buildingId: 0, unit: 'worker' })
    expect(rejections(sim)).toEqual(['queue-full'])
    expect(buildingsOf(sim, 'hq')[0]!.queue).toHaveLength(RULES.productionQueueSize)
  })

  it('refuses a unit the building cannot make, and an unfinished building', () => {
    const sim = makeSim(flatWorld(), RICH)
    send(sim, { kind: 'produce', buildingId: 0, unit: 'infantry' })
    send(sim, { kind: 'build', unitId: 0, building: 'barracks', tile: at(START, 2, 1) })
    send(sim, { kind: 'produce', buildingId: 1, unit: 'infantry' })
    expect(rejections(sim)).toEqual(['invalid', 'not-built'])
  })

  it('refuses when ore is short', () => {
    const { sim, barracks } = withBarracks(testPreset({ startingOre: 160 }))
    send(sim, { kind: 'produce', buildingId: barracks.id, unit: 'shooter' })
    expect(rejections(sim)).toEqual(['insufficient-resources'])
  })

  it('trains in parallel across barracks', () => {
    const sim = makeSim(flatWorld(), RICH)
    send(sim, { kind: 'build', unitId: 0, building: 'barracks', tile: at(START, 2, 1) })
    send(sim, { kind: 'build', unitId: 1, building: 'barracks', tile: at(START, -2, 1) })
    expect(runUntil(sim, () => buildingsOf(sim, 'barracks').every((barracks) => barracks.complete))).toBe(true)
    const [first, second] = buildingsOf(sim, 'barracks')
    send(sim, { kind: 'produce', buildingId: first!.id, unit: 'infantry' })
    send(sim, { kind: 'produce', buildingId: second!.id, unit: 'infantry' })
    run(sim, UNITS.infantry.produceTicks + 2)
    expect(sim.snapshot().units.filter((unit) => unit.kind === 'infantry')).toHaveLength(2)
  })

  it('sends new units to the rally point', () => {
    const { sim, barracks } = withBarracks()
    const rally = at(START, 4, 4)
    send(sim, { kind: 'rally', buildingId: barracks.id, tile: rally })
    send(sim, { kind: 'produce', buildingId: barracks.id, unit: 'infantry' })
    expect(runUntil(sim, () => sim.snapshot().units.some((unit) => unit.kind === 'infantry'))).toBe(true)
    run(sim, 200)
    const infantry = sim.snapshot().units.find((unit) => unit.kind === 'infantry')!
    expect(hexDistance(infantry.tile, rally)).toBe(0)
  })

  it('refuses a rally point on water or off the map', () => {
    const { sim, barracks } = withBarracks()
    send(sim, { kind: 'rally', buildingId: barracks.id, tile: { q: -50, r: -50 } })
    expect(rejections(sim)).toEqual(['invalid'])
  })
})

describe('population cap', () => {
  const crowded = testPreset({ startingOre: 5000, startingWorkers: 9 })

  it('counts units and queued units against the cap', () => {
    const sim = makeSim(flatWorld(), crowded)
    expect(campOf(sim)).toMatchObject({ population: 9, populationCap: 10 })
    send(sim, { kind: 'produce', buildingId: 0, unit: 'worker' })
    send(sim, { kind: 'produce', buildingId: 0, unit: 'worker' })
    expect(rejections(sim)).toEqual(['population-cap'])
    expect(campOf(sim).population).toBe(10)
  })

  it('is raised by a finished generator and never beyond the hard cap', () => {
    const sim = makeSim(flatWorld(), crowded)
    send(sim, { kind: 'build', unitId: 0, building: 'generator', tile: at(START, 2, 1) })
    expect(campOf(sim).populationCap).toBe(10)
    runUntil(sim, () => buildingsOf(sim, 'generator')[0]!.complete)
    expect(campOf(sim).populationCap).toBe(18)
    send(sim, { kind: 'produce', buildingId: 0, unit: 'worker' })
    expect(rejections(sim)).toEqual([])
  })
})
