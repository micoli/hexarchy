import { describe, expect, it } from 'vitest'
import { CELESTIAL_BODIES } from '../content/celestialBodies'
import { FACTIONS } from '../content/factions'
import { MATCH_PRESETS } from '../content/matchPresets'
import { createSimulation } from './simulation'
import { generateWorld } from './worldGenerator'

const play = (factions: string[], bodyIndex = 0, seed = 11, difficulty: 'easy' | 'normal' | 'hard' = 'normal') => {
  const world = generateWorld({ seed, body: CELESTIAL_BODIES[bodyIndex]!, campCount: factions.length, duration: 5 })
  const sim = createSimulation({
    world,
    preset: MATCH_PRESETS[5],
    camps: factions.map((factionId) => ({ factionId, bot: difficulty })),
  })
  const cast = new Set<number>()
  let outcome = sim.snapshot().outcome
  for (let guard = 0; outcome === null && guard < 3200; guard++) {
    sim.step()
    if (sim.tick % 5 !== 0) continue
    const snapshot = sim.snapshot()
    outcome = snapshot.outcome
    for (const camp of snapshot.camps) if (camp.abilityCooldowns.some((ticks) => ticks > 0)) cast.add(camp.id)
  }
  return { sim, cast, outcome: outcome ?? sim.snapshot().outcome }
}

describe('Bot against Bot, one match per Faction', () => {
  const pairs = FACTIONS.map((faction, index) => [faction.id, FACTIONS[(index + 1) % FACTIONS.length]!.id] as const)

  it.each(pairs)(
    '%s against %s ends with an outcome',
    (a, b) => {
      const { outcome, sim } = play([a, b])
      expect(outcome).not.toBeNull()
      expect(sim.tick).toBeLessThanOrEqual(MATCH_PRESETS[5].duration * 600)
    },
    60_000,
  )

  it('plays up to 6 Bots in one game', () => {
    const { outcome } = play(FACTIONS.map((faction) => faction.id))
    expect(outcome).not.toBeNull()
  }, 60_000)

  it.each(CELESTIAL_BODIES.map((body, index) => [body.id, index] as const))(
    'a Bot match on %s ends with an outcome',
    (_id, index) => {
      const { outcome } = play(['guardians', 'swarm', 'burrowers'], index, 3)
      expect(outcome).not.toBeNull()
    },
    60_000,
  )

  it.each(FACTIONS.map((faction) => faction.id))(
    '%s: a hard Bot fires its active Capacités in a real match',
    (factionId) => {
      const { cast } = play([factionId, 'guardians'], 0, 5, 'hard')
      expect(cast.has(0)).toBe(true)
    },
    60_000,
  )
})
