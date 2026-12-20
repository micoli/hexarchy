import { mkdirSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CELESTIAL_BODIES } from '../content/celestialBodies'
import type { Order, TimedOrder } from '../shared/orders'
import type { ReplayCamp, ReplayRecord } from '../shared/replay'
import { createReplaySimulation, indexOrders, stepReplay, verifyReplay } from './replay'

// Reference games: replayed in CI, their final state hash must never move unless the rules change on purpose.
// After such a change, regenerate them with `npm run replays:update` and commit the new files.
interface Reference {
  name: string
  seed: number
  bodyId: string
  camps: ReplayCamp[]
  orders: TimedOrder[]
}

const camp = (factionId: string, bot: ReplayCamp['bot'], name: string, colorIndex: number): ReplayCamp => ({
  factionId,
  bot,
  name,
  colorIndex,
})

const opening = (camp: number): TimedOrder[] => {
  const order = (tick: number, entry: Order): TimedOrder => ({ tick, camp, order: entry })
  return [
    order(1, { kind: 'collect', unitIds: [0, 1, 2], depositId: 0 }),
    order(2, { kind: 'produce', buildingId: 0, unit: 'worker' }),
    order(40, { kind: 'burrow', unitIds: [0], burrowed: true }),
    order(300, { kind: 'research' }),
    order(900, { kind: 'ability', ability: 'brood', tile: { q: 12, r: 12 } }),
  ]
}

const REFERENCES: Reference[] = [
  {
    name: 'swarm-vs-aerians-cinder-moon',
    seed: 101,
    bodyId: 'cinder-moon',
    camps: [camp('swarm', 'normal', 'Alpha', 0), camp('aerians', 'normal', 'Beta', 1)],
    orders: [],
  },
  {
    name: 'burrowers-vs-illusionists-ember-dunes',
    seed: 202,
    bodyId: 'ember-dunes',
    camps: [camp('burrowers', 'hard', 'Alpha', 0), camp('illusionists', 'hard', 'Beta', 1)],
    orders: [],
  },
  {
    name: 'human-guardians-vs-artillerists-glacier-moon',
    seed: 303,
    bodyId: 'glacier-moon',
    camps: [camp('guardians', null, 'Human', 0), camp('artillerists', 'normal', 'Beta', 1)],
    orders: opening(0),
  },
  {
    name: 'six-factions-toxic-world',
    seed: 404,
    bodyId: 'toxic-world',
    camps: ['aerians', 'artillerists', 'guardians', 'illusionists', 'burrowers', 'swarm'].map((faction, index) =>
      camp(faction, 'normal', `Bot ${index + 1}`, index),
    ),
    orders: [],
  },
]

const record = (reference: Reference): ReplayRecord => {
  const base = { version: 1 as const, id: reference.name, savedAt: 0, seed: reference.seed, bodyId: reference.bodyId, duration: 5 as const }
  const draft: ReplayRecord = {
    ...base,
    camps: reference.camps,
    orders: reference.orders,
    endTick: 0,
    finalHash: 0,
    winner: null,
    reason: 'points',
  }
  const sim = createReplaySimulation(draft)
  const byTick = indexOrders(draft.orders)
  while (sim.snapshot().outcome === null) stepReplay(sim, byTick)
  const { outcome } = sim.snapshot()
  return { ...draft, orders: [...sim.orderLog], endTick: sim.tick, finalHash: sim.hash(), winner: outcome!.winner, reason: outcome!.reason }
}

const fixtures = import.meta.glob<ReplayRecord>('./fixtures/replays/*.json', { eager: true, import: 'default' })
const fixturePath = (name: string) => `./fixtures/replays/${name}.json`

if (process.env.UPDATE_REPLAYS) {
  describe('reference Replays: regenerate', () => {
    it('writes the fixtures', () => {
      mkdirSync(new URL('./fixtures/replays/', import.meta.url), { recursive: true })
      for (const reference of REFERENCES) {
        writeFileSync(new URL(fixturePath(reference.name), import.meta.url), `${JSON.stringify(record(reference))}\n`)
      }
    }, 300_000)
  })
} else {
  describe('reference Replays', () => {
    it('covers every reference game and every body', () => {
      expect(Object.keys(fixtures).sort()).toEqual(REFERENCES.map((reference) => fixturePath(reference.name)).sort())
      expect(new Set(REFERENCES.map((reference) => reference.bodyId))).toEqual(new Set(CELESTIAL_BODIES.map((body) => body.id)))
    })

    it.each(REFERENCES.map((reference) => reference.name))(
      '%s replays to the recorded final hash',
      (name) => {
        const saved = fixtures[fixturePath(name)]!
        expect(saved.orders.length).toBeGreaterThanOrEqual(0)
        const verdict = verifyReplay(saved)
        expect(verdict.tick).toBe(saved.endTick)
        expect(verdict.hash).toBe(saved.finalHash)
      },
      120_000,
    )
  })
}
