import { describe, expect, it } from 'vitest'
import { CELESTIAL_BODIES } from '../content/celestialBodies'
import { MATCH_PRESETS } from '../content/matchPresets'
import { RULES } from '../content/rules'
import { RESEARCH } from '../content/tech'
import { UNITS } from '../content/units'
import { hexDistance } from '../shared/hex'
import { ARENA_CENTER, at, makeArena, testPreset } from './testHelpers'
import { generateWorld } from './worldGenerator'

const body = CELESTIAL_BODIES[0]

describe('Danger environnemental', () => {
  const plans = (seed: number) => generateWorld({ seed, body, campCount: 2, duration: 10 }).hazards

  it('is drawn from the Seed: same Seed, same zones', () => {
    expect(plans(42)).toEqual(plans(42))
    expect(plans(42)).not.toEqual(plans(43))
  })

  it('announces each zone 30 seconds before it is active for about 20 seconds', () => {
    const [first] = plans(42)
    expect(first!.startTick - first!.alertTick).toBe(300)
    expect(first!.endTick - first!.startTick).toBe(200)
    expect(first!.radius).toBe(4)
  })

  it('stays away from the starting positions', () => {
    const world = generateWorld({ seed: 42, body, campCount: 2, duration: 10 })
    for (const plan of world.hazards) {
      for (const start of world.starts) expect(hexDistance(plan.tile, start)).toBeGreaterThanOrEqual(RULES.hazardMinStartDistance)
    }
  })

  it('hurts everything in the zone only while it is active', () => {
    const arena = makeArena()
    arena.world.hazards = [
      { id: 0, kind: 'lightning-storm', tile: ARENA_CENTER, radius: 4, damagePerTick: 2, alertTick: 2, startTick: 5, endTick: 10 },
    ]
    const inside = arena.spawn(0, 'infantry', at(ARENA_CENTER, 2, 0))
    const outside = arena.spawn(0, 'infantry', at(ARENA_CENTER, 6, 0))
    arena.tick(4)
    expect(inside.hp).toBe(UNITS.infantry.hp)
    arena.tick(10)
    expect(inside.hp).toBe(UNITS.infantry.hp - 2 * 5)
    expect(outside.hp).toBe(UNITS.infantry.hp)
  })
})

describe('Palier technologique and unités d’élite', () => {
  const lowTier = () => makeArena({ preset: testPreset({ startingTier: 1, startingOre: 5000, startingCrystal: 2000 }) })
  const barracksFor = (arena: ReturnType<typeof makeArena>) => {
    const hq = arena.world.buildings.find((building) => building.camp === 0)!
    arena.world.buildings.push({ ...hq, id: 77, kind: 'barracks', tile: at(hq.tile, 3, 0), complete: true, queue: [] })
    return 77
  }

  it('locks a unit behind its tier until the research is paid and done', () => {
    const arena = lowTier()
    const barracks = barracksFor(arena)
    arena.tick(1, [{ camp: 0, order: { kind: 'produce', buildingId: barracks, unit: 'mortar' } }])
    expect(arena.world.events.map((event) => event.reason)).toEqual(['tier-locked'])
    arena.tick(1, [{ camp: 0, order: { kind: 'research' } }])
    const camp = arena.world.camps[0]!
    expect(camp.ore).toBe(5000 - RESEARCH[2].ore)
    expect(camp.crystal).toBe(2000 - RESEARCH[2].crystal)
    expect(camp.tier).toBe(1)
    arena.tick(RESEARCH[2].ticks)
    expect(camp.tier).toBe(2)
    arena.tick(1, [{ camp: 0, order: { kind: 'produce', buildingId: barracks, unit: 'mortar' } }])
    expect(arena.world.buildings.find((building) => building.id === barracks)!.queue).toEqual(['mortar'])
  })

  it('refuses a research without the resources, one at a time, and past tier 3', () => {
    const arena = makeArena({ preset: testPreset({ startingTier: 1, startingCrystal: 0 }) })
    arena.tick(1, [{ camp: 0, order: { kind: 'research' } }])
    expect(arena.world.events.map((event) => event.reason)).toEqual(['insufficient-resources'])
    arena.world.events = []
    arena.world.camps[0]!.crystal = 1000
    arena.tick(1, [{ camp: 0, order: { kind: 'research' } }])
    arena.tick(1, [{ camp: 0, order: { kind: 'research' } }])
    expect(arena.world.events.map((event) => event.reason)).toEqual(['research-busy'])
    arena.world.events = []
    arena.world.camps[0]!.research = null
    arena.world.camps[0]!.tier = 3
    arena.tick(1, [{ camp: 0, order: { kind: 'research' } }])
    expect(arena.world.events.map((event) => event.reason)).toEqual(['max-tier'])
  })

  it('costs Minerai and Cristal and caps élite units at 3 per Camp', () => {
    expect(UNITS.titan.crystal).toBeGreaterThan(0)
    expect(UNITS.titan.ore).toBeGreaterThan(0)
    expect(RULES.eliteCap).toBe(3)
    const arena = makeArena({ preset: testPreset({ startingTier: 3, startingOre: 9000, startingCrystal: 9000 }) })
    const barracks = barracksFor(arena)
    const hq = arena.world.buildings.find((building) => building.camp === 0)!
    for (let i = 0; i < 3; i++) arena.world.buildings.push({ ...hq, id: 80 + i, kind: 'generator', tile: at(hq.tile, -3, i), queue: [] })
    for (let i = 0; i < 4; i++) {
      arena.tick(1, [{ camp: 0, order: { kind: 'produce', buildingId: barracks, unit: 'titan' } }])
    }
    expect(arena.world.buildings.find((building) => building.id === barracks)!.queue).toEqual(['titan', 'titan', 'titan'])
    expect(arena.world.events.map((event) => event.reason)).toEqual(['elite-cap'])
  })

  it('reserves the Gardiens’ unique unit and Générateur de bouclier to their Faction', () => {
    const arena = makeArena({ preset: testPreset({ startingTier: 2, startingOre: 5000, startingCrystal: 500 }) })
    const barracks = barracksFor(arena)
    arena.tick(1, [{ camp: 0, order: { kind: 'produce', buildingId: barracks, unit: 'warden' } }])
    expect(arena.world.events.map((event) => event.reason)).toEqual(['invalid'])

    const guardians = makeArena({
      preset: testPreset({ startingTier: 2, startingOre: 5000, startingCrystal: 500 }),
      camps: [
        { factionId: 'guardians', bot: null },
        { factionId: 'aerians', bot: null },
      ],
    })
    const own = barracksFor(guardians)
    guardians.tick(1, [{ camp: 0, order: { kind: 'produce', buildingId: own, unit: 'warden' } }])
    expect(guardians.world.buildings.find((building) => building.id === own)!.queue).toEqual(['warden'])
    const worker = guardians.world.units.find((unit) => unit.camp === 0 && unit.kind === 'worker')!
    const hq = guardians.world.buildings.find((building) => building.camp === 0)!
    guardians.tick(1, [{ camp: 0, order: { kind: 'build', unitId: worker.id, building: 'shieldGenerator', tile: at(hq.tile, 0, 3) } }])
    expect(guardians.world.buildings.some((building) => building.kind === 'shieldGenerator')).toBe(true)
  })
})

describe('presets', () => {
  it('keeps the Victoire aux points clock tied to the match length', () => {
    const arena = makeArena({ preset: MATCH_PRESETS[5] })
    expect(arena.world.endTick).toBe(5 * 60 * 10)
  })
})
