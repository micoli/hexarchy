import { describe, it } from 'vitest'
import { CELESTIAL_BODIES } from '../content/celestialBodies'
import { FACTIONS } from '../content/factions'
import { MATCH_PRESETS } from '../content/matchPresets'
import { createSimulation } from './simulation'
import { generateWorld } from './worldGenerator'

// Balance harness: `npm run balance`. Skipped in the regular test run.
const enabled = process.env.BALANCE === '1'
const SEEDS = Number(process.env.BALANCE_SEEDS ?? 2)
const BODIES = Number(process.env.BALANCE_BODIES ?? CELESTIAL_BODIES.length)

interface Tally {
  wins: number
  losses: number
  draws: number
}

const duel = (a: string, b: string, bodyIndex: number, seed: number) => {
  const world = generateWorld({ seed, body: CELESTIAL_BODIES[bodyIndex]!, campCount: 2, duration: 5 })
  const sim = createSimulation({
    world,
    preset: MATCH_PRESETS[5],
    camps: [a, b].map((factionId) => ({ factionId, bot: 'normal' as const })),
  })
  let outcome = sim.snapshot().outcome
  for (let guard = 0; outcome === null && guard < 3200; guard++) {
    sim.step()
    if (sim.tick % 5 === 0) outcome = sim.snapshot().outcome
  }
  return (outcome ?? sim.snapshot().outcome)?.winner ?? null
}

describe.skipIf(!enabled)('Faction balance', () => {
  it('prints the win matrix', { timeout: 3_600_000 }, () => {
    const ids = FACTIONS.map((faction) => faction.id as string)
    const tally = new Map(ids.map((id) => [id, { wins: 0, losses: 0, draws: 0 } as Tally]))
    const matrix = new Map<string, number>()
    for (const a of ids)
      for (const b of ids) {
        if (a === b) continue
        for (let body = 0; body < BODIES; body++)
          for (let seed = 1; seed <= SEEDS; seed++) {
            const winner = duel(a, b, body, seed)
            const key = `${a}>${b}`
            if (winner === null) {
              tally.get(a)!.draws++
              tally.get(b)!.draws++
              continue
            }
            const [won, lost] = winner === 0 ? [a, b] : [b, a]
            tally.get(won)!.wins++
            tally.get(lost)!.losses++
            if (winner === 0) matrix.set(key, (matrix.get(key) ?? 0) + 1)
          }
      }
    const lines = ids.map((id) => {
      const { wins, losses, draws } = tally.get(id)!
      const games = wins + losses + draws
      return `${id.padEnd(13)} win ${((100 * wins) / games).toFixed(1).padStart(5)}%  loss ${((100 * losses) / games).toFixed(1).padStart(5)}%  draw ${((100 * draws) / games).toFixed(1).padStart(5)}%  (${games})`
    })
    console.log(`\n${lines.join('\n')}\n`)
  })
})
