import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MATCH_PRESETS } from '../content/matchPresets'
import { generateMatchWorld } from '../sim/matchWorld'
import { replayOrders } from '../sim/replay'
import { createSimulation } from '../sim/simulation'
import { createTestNetwork, lobbyOf, selfOf } from './netKit'

const prepareGame = () => {
  const net = createTestNetwork()
  const host = net.startHost('Olivier')
  const guest = net.joinAs('g1', 'token-1', 'Alice')
  net.step(2)
  guest.session.act({ kind: 'setReady', ready: true })
  net.step(2)
  return { net, host, guest }
}

const startGame = () => {
  const setup = prepareGame()
  setup.host.session.act({ kind: 'start' })
  setup.net.step(2)
  return setup
}

const unitsOf = (net: ReturnType<typeof createTestNetwork>, camp: number) =>
  net.drivers[0]!.simulation!.snapshot().units.filter((unit) => unit.camp === camp)

describe('lobby rights and rules', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('seats a guest and shows the roster to everyone', () => {
    const { host, guest } = prepareGame()
    expect(lobbyOf(guest).players.map((player) => player.name)).toEqual(['Olivier', 'Alice'])
    expect(host.match.snapshotFor('host').room.players).toHaveLength(2)
    expect(selfOf(guest).isHost).toBe(false)
  })

  it('lets only the Hôte change the settings, and tells every guest', () => {
    const { net, host, guest } = prepareGame()
    guest.session.act({ kind: 'configure', changes: { seed: 99 } })
    net.step(2)
    expect(lobbyOf(guest).settings.seed).toBe(1234)
    host.session.act({ kind: 'configure', changes: { seed: 99, duration: 5 } })
    net.step(2)
    expect(lobbyOf(guest).settings).toMatchObject({ seed: 99, duration: 5 })
  })

  it('lets only the Hôte add Bots and start', () => {
    const { net, host, guest } = prepareGame()
    guest.session.act({ kind: 'addBot' })
    guest.session.act({ kind: 'start' })
    net.step(2)
    expect(lobbyOf(guest).players).toHaveLength(2)
    expect(lobbyOf(guest).phase).toBe('lobby')
    host.session.act({ kind: 'addBot' })
    net.step(2)
    expect(lobbyOf(guest).players.filter((player) => player.isBot)).toHaveLength(1)
  })

  it('gives every player a different Couleur de Camp and refuses a taken one', () => {
    const { net, host, guest } = prepareGame()
    host.session.act({ kind: 'addBot' })
    net.step(2)
    const colors = lobbyOf(guest).players.map((player) => player.colorIndex)
    expect(new Set(colors).size).toBe(colors.length)
    const hostColor = colors[0]!
    guest.session.act({ kind: 'setColor', colorIndex: hostColor })
    net.step(2)
    expect(selfOf(guest).colorIndex).toBe(colors[1])
    guest.session.act({ kind: 'setColor', colorIndex: 5 })
    net.step(2)
    expect(selfOf(guest).colorIndex).toBe(5)
  })

  it('lets two players pick the same Faction', () => {
    const { net, host, guest } = prepareGame()
    host.session.act({ kind: 'setFaction', factionId: 'swarm' })
    guest.session.act({ kind: 'setFaction', factionId: 'swarm' })
    net.step(2)
    expect(lobbyOf(guest).players.map((player) => player.factionId)).toEqual(['swarm', 'swarm'])
  })

  it('refuses to start until every human is ready, and resets readiness when the settings change', () => {
    const net = createTestNetwork()
    const host = net.startHost()
    const guest = net.joinAs('g1', 't1')
    net.step(2)
    host.session.act({ kind: 'start' })
    net.step(2)
    expect(lobbyOf(guest).phase).toBe('lobby')
    guest.session.act({ kind: 'setReady', ready: true })
    net.step(2)
    host.session.act({ kind: 'configure', changes: { seed: 5 } })
    net.step(2)
    expect(selfOf(guest).ready).toBe(false)
  })

  it('seats only the Bots, and the humans spectate, in Bots only mode', () => {
    const { net, host, guest } = prepareGame()
    host.session.act({ kind: 'configure', changes: { botsOnly: true } })
    host.session.act({ kind: 'start' })
    net.step(2)
    expect(lobbyOf(guest).phase).toBe('lobby')
    host.session.act({ kind: 'addBot' })
    host.session.act({ kind: 'addBot' })
    host.session.act({ kind: 'start' })
    net.step(2)
    const room = lobbyOf(guest)
    expect(room.phase).toBe('playing')
    expect(room.campCount).toBe(2)
    expect(room.players.filter((player) => player.role === 'player').every((player) => player.isBot)).toBe(true)
    expect(selfOf(guest).role).toBe('spectator')
  })

  it('keeps the number of Camps within the places taken', () => {
    const { net, host, guest } = prepareGame()
    host.session.act({ kind: 'configure', changes: { maxCamps: 2 } })
    host.session.act({ kind: 'addBot' })
    net.step(2)
    expect(lobbyOf(guest).players).toHaveLength(2)
  })
})

describe('playing', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('runs the same game on both sides and starts Camps in roster order', () => {
    const { net, guest } = startGame()
    net.advanceGame(5)
    net.step(2)
    const room = lobbyOf(guest)
    expect(room.phase).toBe('playing')
    expect(room.campCount).toBe(2)
    expect(selfOf(guest).camp).toBe(1)
    expect(guest.state.current.snapshot!.game!.tick).toBe(5)
    expect(guest.state.current.snapshot!.game!.camps).toHaveLength(2)
  })

  it('applies a guest Order at the Tick after it is received', () => {
    const { net, guest } = startGame()
    net.advanceGame(3)
    const own = unitsOf(net, 1)
    guest.session.sendOrder(net.order(own.map((unit) => unit.id)))
    net.step(2)
    const sim = net.drivers[0]!.simulation!
    expect(sim.orderLog).toHaveLength(0)
    net.advanceGame(1)
    expect(sim.orderLog).toEqual([expect.objectContaining({ tick: 4, camp: 1 })])
  })

  it('never sends a guest the units, buildings or Cristal of a rival it cannot see', () => {
    const { net, guest, host } = startGame()
    net.advanceGame(5)
    net.step(2)
    const received = guest.state.current.snapshot!.game!
    expect(unitsOf(net, 0).length).toBeGreaterThan(0)
    expect(received.units.every((unit) => unit.camp === 1)).toBe(true)
    expect(received.buildings.every((building) => building.camp === 1)).toBe(true)
    expect(received.camps[0]).toMatchObject({ ore: 0, crystal: 0 })
    expect(received.fog[0]).toBeNull()
    expect(host.match.snapshotFor('host').game!.units.every((unit) => unit.camp === 0)).toBe(true)
  })

  it('refuses Orders on units that belong to another Camp', () => {
    const { net, guest } = startGame()
    const before = unitsOf(net, 0).map((unit) => unit.tile)
    guest.session.sendOrder(net.order(unitsOf(net, 0).map((unit) => unit.id)))
    net.step(2)
    net.advanceGame(20)
    expect(unitsOf(net, 0).map((unit) => unit.tile)).toEqual(before)
    net.step(2)
    expect(guest.state.current.snapshot!.events).toEqual([expect.objectContaining({ kind: 'rejected', reason: 'invalid', camp: 1 })])
  })

  it('ignores messages from peers that never joined', () => {
    const { net, host } = startGame()
    const stranger = net.hub.connect('stranger')
    stranger.listen({ peerJoin: () => {}, peerLeave: () => {}, message: () => {} })
    stranger.send({ type: 'input', input: net.order(unitsOf(net, 0).map((unit) => unit.id)) }, 'host')
    stranger.send({ type: 'action', action: { kind: 'chat', text: 'hi' } }, 'host')
    net.step(2)
    net.advanceGame(5)
    expect(net.drivers[0]!.simulation!.orderLog).toHaveLength(0)
    expect(host.match.snapshotFor('host').room.chat).toHaveLength(0)
  })

  it('does not change what the simulation computes', () => {
    const { net, guest, host } = startGame()
    guest.session.sendOrder(net.order(unitsOf(net, 1).map((unit) => unit.id)))
    net.step(2)
    net.advanceGame(60)
    const original = net.drivers[0]!.simulation!
    const { seed, bodyId, duration } = host.match.currentSettings
    const replay = createSimulation({
      world: generateMatchWorld({ seed, bodyId, duration }, 2),
      preset: MATCH_PRESETS[duration],
    })
    replayOrders(replay, original.orderLog, 60)
    expect(replay.hash()).toBe(original.hash())
  })
})
