import 'fake-indexeddb/auto'
import { guardedSavedGames, indexedDbSavedGames, loadSavedGame, SAVED_GAME_LIFETIME_MS } from '@micoli/p2p-game'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HOST_ID, HostMatch } from './hostMatch'
import { createTestNetwork, selfOf } from './netKit'
import type { GameProtocol } from './protocol'
import type { SavedGame } from './session'

const store = guardedSavedGames(indexedDbSavedGames<GameProtocol>('hexarchy-test'))

const playAGame = () => {
  const net = createTestNetwork()
  const host = net.startHost('Olivier')
  const guest = net.joinAs('g1', 'token-1', 'Alice')
  net.step(2)
  guest.session.act({ kind: 'setReady', ready: true })
  net.step(2)
  host.session.act({ kind: 'start' })
  net.step(2)
  const units = net.drivers[0]!.simulation!.snapshot().units.filter((unit) => unit.camp === 1)
  net.advanceGame(5)
  guest.session.sendOrder(net.order(units.map((unit) => unit.id)))
  net.step(2)
  net.advanceGame(40)
  net.clock.now += 11_000
  net.step(1)
  return { net, host, guest }
}

const saveOf = (net: ReturnType<typeof createTestNetwork>): SavedGame => {
  const { save, seats, joined } = net.persisted.at(-1)!
  return { replica: { epoch: 0, game: save, seats, joined }, selfId: HOST_ID, savedAt: Date.now() }
}

describe('Sauvegarde locale and Reprise', () => {
  beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }))
  afterEach(() => void vi.useRealTimers())

  it('writes the game to the store and reads it back for the same code only', async () => {
    const { net } = playAGame()
    vi.useRealTimers()
    await store.save('ABCDE', saveOf(net))
    expect((await loadSavedGame(store, 'ABCDE'))?.replica.game.tick).toBe(net.drivers[0]!.simulation!.tick)
    expect(await loadSavedGame(store, 'ZZZZZ')).toBeNull()
  })

  it('forgets a game after 24 h', async () => {
    const { net } = playAGame()
    vi.useRealTimers()
    await store.save('OLD22', { ...saveOf(net), savedAt: 1000 })
    expect(await loadSavedGame(store, 'OLD22', 1000 + SAVED_GAME_LIFETIME_MS + 1)).toBeNull()
    expect(await store.load('OLD22')).toBeNull()
  })

  it('resumes to the same state by replaying the Orders', () => {
    const { net } = playAGame()
    const original = net.drivers[0]!.simulation!
    const saved = saveOf(net)

    const later = createTestNetwork()
    const match = HostMatch.restore(later.deps, saved.replica.game)
    const resumed = later.drivers[0]!.simulation!
    expect(resumed.tick).toBe(saved.replica.game.tick)
    expect(resumed.hash()).toBe(original.hash())
    expect(match.currentPhase).toBe('playing')
  })

  it('lets guests wait with a counter, then get their place back with their token', () => {
    const { net, guest } = playAGame()
    const saved = saveOf(net)
    net.hub.disconnect('host')
    net.step(1)
    net.clock.now += 5000
    net.step(1)
    expect(guest.state.current.error).toBe('hostAway')
    expect(guest.state.current.awaySince).toBeLessThan(net.clock.now)

    const later = createTestNetwork()
    const match = HostMatch.restore(later.deps, saved.replica.game)
    const host = later.startHost('Olivier', match, {
      hostToken: saved.replica.seats.find(([, seat]) => seat.id === HOST_ID)![0],
      seats: saved.replica.seats,
      joined: saved.replica.joined,
    })
    expect(match.snapshotFor(HOST_ID).room.players.find((player) => player.name === 'Alice')?.presence).toBe('away')
    const returning = later.joinAs('g1-again', 'token-1', 'Alice on a new tab')
    later.step(3)
    expect(selfOf(returning)).toMatchObject({ name: 'Alice', camp: 1, presence: 'connected' })
    expect(host.match.snapshotFor(HOST_ID).room.players).toHaveLength(2)
  })
})
