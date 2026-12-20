import { describe, expect, it } from 'vitest'
import { CELESTIAL_BODIES } from '../content/celestialBodies'
import { MATCH_PRESETS, type MatchDuration } from '../content/matchPresets'
import { createSimulation } from './simulation'
import { generateWorld } from './worldGenerator'

const DURATIONS: MatchDuration[] = [5, 10, 20, 40]

describe('Corps célestes', () => {
  it('offers four bodies, each with a dominant biome, 2 to 3 secondary ones and its own Danger', () => {
    expect(CELESTIAL_BODIES).toHaveLength(4)
    expect(new Set(CELESTIAL_BODIES.map((body) => body.hazard.id)).size).toBe(4)
    for (const body of CELESTIAL_BODIES) {
      expect(body.secondary.length).toBeGreaterThanOrEqual(2)
      expect(body.secondary.length).toBeLessThanOrEqual(3)
      expect(body.secondary.every(({ terrain }) => terrain !== body.dominant)).toBe(true)
    }
  })

  it.each(CELESTIAL_BODIES.map((body) => body.id))('%s: draws the same Dangers from the same Seed, others from another', (id) => {
    const body = CELESTIAL_BODIES.find((candidate) => candidate.id === id)!
    const plan = (seed: number) => generateWorld({ seed, body, campCount: 3, duration: 10 }).hazards
    expect(plan(21)).toEqual(plan(21))
    expect(plan(21)).not.toEqual(plan(22))
    expect(plan(21).every((hazard) => hazard.kind === body.hazard.id && hazard.radius === body.hazard.radius)).toBe(true)
  })

  it.each(CELESTIAL_BODIES.map((body) => body.id))('%s: a full simulation with its Danger hashes the same twice', (id) => {
    const body = CELESTIAL_BODIES.find((candidate) => candidate.id === id)!
    const run = () => {
      const world = generateWorld({ seed: 3, body, campCount: 2, duration: 5 })
      const sim = createSimulation({
        world,
        preset: MATCH_PRESETS[5],
        camps: [
          { factionId: 'swarm', bot: 'normal' },
          { factionId: 'aerians', bot: 'normal' },
        ],
      })
      for (let i = 0; i < 1500; i++) sim.step()
      return sim.hash()
    }
    expect(run()).toBe(run())
  })

  it.each(DURATIONS)('applies the %i min preset to every body', (duration) => {
    for (const body of CELESTIAL_BODIES) {
      const world = generateWorld({ seed: 4, body, campCount: 2, duration })
      const sim = createSimulation({ world, preset: MATCH_PRESETS[duration] })
      const camp = sim.snapshot().camps[0]!
      expect(camp.ore).toBe(MATCH_PRESETS[duration].startingOre)
      expect(camp.tier).toBe(MATCH_PRESETS[duration].startingTier)
      expect(world.hazards.length).toBeGreaterThan(0)
      expect(world.hazards.at(-1)!.alertTick).toBeLessThan(duration * 600)
    }
  })

  it('hurts what stands in an active zone, according to the body', () => {
    for (const body of CELESTIAL_BODIES) {
      const world = generateWorld({ seed: 2, body, campCount: 2, duration: 5 })
      const plan = world.hazards[0]!
      expect(plan.damagePerTick).toBe(body.hazard.damagePerTick)
      expect(plan.endTick - plan.startTick).toBe(body.hazard.activeTicks)
      expect(plan.startTick - plan.alertTick).toBe(body.hazard.alertTicks)
    }
  })
})
