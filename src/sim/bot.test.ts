import { describe, expect, it } from 'vitest'
import { BOT_PROFILES } from '../content/botProfiles'
import { CELESTIAL_BODIES } from '../content/celestialBodies'
import { MATCH_PRESETS } from '../content/matchPresets'
import { initialBotState, thinkBot } from './bot'
import { createBotView } from './botView'
import { replayOrders } from './replay'
import type { CampSetup } from './setup'
import { createSimulation } from './simulation'
import { ARENA_CENTER, at, makeArena } from './testHelpers'
import { generateWorld } from './worldGenerator'

const sources = import.meta.glob('./bot.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

const duel = (a: CampSetup, b: CampSetup, seed = 7) => {
  const world = generateWorld({ seed, body: CELESTIAL_BODIES[0], campCount: 2, duration: 10 })
  return createSimulation({ world, preset: MATCH_PRESETS[10], camps: [a, b] })
}

const bot = (bot: CampSetup['bot'], factionId = 'guardians'): CampSetup => ({ factionId, bot })

describe('Bot without cheating', () => {
  it('only imports its view, never the full world', () => {
    const [source] = Object.values(sources)
    expect(source).not.toMatch(/from '\.\/(world|simulation|vision)'/)
  })

  it('does not see a rival unit hidden in the Brouillard de guerre', () => {
    const arena = makeArena()
    const hidden = arena.spawn(1, 'infantry', at(ARENA_CENTER, 0, 0))
    const view = createBotView(arena.world, 0)
    expect(view.enemyUnits).toEqual([])
    expect(view.enemyBuildings).toEqual([])
    expect(JSON.stringify(view.units)).not.toContain(`"id":${hidden.id},"kind":"infantry"`)
    arena.spawn(0, 'shooter', ARENA_CENTER)
    expect(createBotView(arena.world, 0).enemyUnits.map((unit) => unit.id)).toEqual([hidden.id])
  })

  it('decides the same thing whatever an unseen rival does', () => {
    const decide = (rivalTile: { q: number; r: number } | null) => {
      const arena = makeArena({ camps: [bot('normal'), bot(null)] })
      if (rivalTile) arena.spawn(1, 'titan', rivalTile)
      const state = initialBotState('normal')
      return thinkBot(state, createBotView(arena.world, 0))
    }
    const quiet = decide(null)
    expect(decide(at(ARENA_CENTER, 3, 3))).toEqual(quiet)
    expect(decide(at(ARENA_CENTER, -8, 5))).toEqual(quiet)
  })

  it('reacts to a rival it does see near its base', () => {
    const arena = makeArena({ camps: [bot('normal'), bot(null)] })
    const hq = arena.world.buildings.find((building) => building.camp === 0)!
    arena.spawn(0, 'shooter', at(hq.tile, 2, 2))
    arena.spawn(1, 'infantry', at(hq.tile, 4, 2))
    const orders = thinkBot(initialBotState('normal'), createBotView(arena.world, 0))
    expect(orders.some((order) => order.kind === 'amove')).toBe(true)
  })
})

describe('Bot behaviour', () => {
  it.each(['easy', 'normal', 'hard'] as const)('a %s Bot stays within its actions per minute', (difficulty) => {
    const arena = makeArena({ camps: [bot(difficulty), bot(null)] })
    const { actionsPerMinute, thinkInterval } = BOT_PROFILES[difficulty]
    const hq = arena.world.buildings.find((building) => building.camp === 0)!
    for (let i = 0; i < 12; i++) arena.spawn(0, 'worker', at(hq.tile, 2 + (i % 4), Math.floor(i / 4)))
    const state = initialBotState(difficulty)
    let count = 0
    for (let tick = 0; tick < 600; tick += thinkInterval) count += thinkBot(state, createBotView(arena.world, 0)).length
    expect(count).toBeLessThanOrEqual(actionsPerMinute + 4)
  })

  it('tunes expansion, aggression and micro precision by difficulty', () => {
    const { easy, normal, hard } = BOT_PROFILES
    expect([easy, normal, hard].map((profile) => profile.expansionSpeed)).toEqual([1, 2, 3])
    expect(easy.attackArmySize).toBeGreaterThan(normal.attackArmySize)
    expect(normal.attackArmySize).toBeGreaterThan(hard.attackArmySize)
    expect(easy.microPrecision).toBeLessThan(normal.microPrecision)
    expect(normal.microPrecision).toBeLessThan(hard.microPrecision)
    expect(easy.thinkInterval).toBeGreaterThan(hard.thinkInterval)
  })

  it('goes economy first, then army: workers, buildings, research and a Guardian squad', () => {
    const sim = duel(bot('normal'), bot(null, 'aerians'))
    for (let i = 0; i < 1500; i++) sim.step()
    const snapshot = sim.snapshot()
    const own = (kind: string) =>
      snapshot.buildings.filter((building) => building.camp === 0 && building.kind === kind && building.complete)
    expect(own('barracks').length).toBeGreaterThan(0)
    expect(own('shieldGenerator')).toHaveLength(1)
    expect(snapshot.camps[0]!.tier).toBeGreaterThan(1)
    expect(snapshot.units.filter((unit) => unit.camp === 0 && unit.kind === 'worker').length).toBeGreaterThanOrEqual(5)
    expect(snapshot.units.some((unit) => unit.camp === 0 && unit.kind === 'warden')).toBe(true)
    expect(snapshot.camps[1]!.ore).toBeGreaterThan(0)
  })

  it('takes a game to its end against another Bot, and the stronger difficulty wins', () => {
    const sim = duel(bot('hard'), bot('easy'), 2)
    for (let i = 0; i < 6000 && !sim.snapshot().outcome; i++) sim.step()
    expect(sim.snapshot().outcome).toMatchObject({ reason: 'elimination', winner: 0 })
  })

  it('takes over a Camp when handed control and gives it back', () => {
    const sim = duel(bot(null), bot(null, 'aerians'))
    sim.enqueue({ kind: 'control', bot: 'normal' }, 0)
    for (let i = 0; i < 600; i++) sim.step()
    expect(sim.snapshot().buildings.filter((building) => building.camp === 0).length).toBeGreaterThan(1)
    expect(sim.snapshot().buildings.filter((building) => building.camp === 1)).toHaveLength(1)
    sim.enqueue({ kind: 'control', bot: null }, 0)
    sim.step()
    const before = sim.snapshot().buildings.filter((building) => building.camp === 0).length
    for (let i = 0; i < 400; i++) sim.step()
    expect(sim.snapshot().buildings.filter((building) => building.camp === 0).length).toBe(before)
  })
})

describe('determinism with combat and Bots', () => {
  const play = (ticks: number) => {
    const sim = duel(bot('normal'), bot(null, 'aerians'), 11)
    const hashes: number[] = []
    for (let i = 0; i < ticks; i++) {
      if (i === 40) sim.enqueue({ kind: 'control', bot: 'hard' }, 1)
      sim.step()
      hashes.push(sim.hash())
    }
    return { sim, hashes }
  }

  it('gives the same hash at every tick for the same Seed and orders', () => {
    expect(play(1500).hashes).toEqual(play(1500).hashes)
  })

  it('actually fights in that game', () => {
    const { sim } = play(2500)
    const snapshot = sim.snapshot()
    expect(snapshot.camps.some((camp) => camp.eliminated) || snapshot.units.some((unit) => unit.hp < 40)).toBe(true)
  })

  it('replays from the order log to the same final hash', () => {
    const { sim } = play(2000)
    const replay = duel(bot('normal'), bot(null, 'aerians'), 11)
    replayOrders(replay, sim.orderLog, 2000)
    expect(replay.hash()).toBe(sim.hash())
  })
})
