import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AWAY_TO_BOT_MS } from '../content/netRules'
import { createTestNetwork, lobbyOf, selfOf } from './netKit'

const startGame = () => {
  const net = createTestNetwork()
  const host = net.startHost('Olivier')
  const guest = net.joinAs('g1', 'token-1', 'Alice')
  net.step(2)
  guest.session.act({ kind: 'setReady', ready: true })
  net.step(2)
  host.session.act({ kind: 'start' })
  net.step(2)
  return { net, host, guest }
}

const playerNamed = (host: ReturnType<typeof startGame>['host'], name: string) =>
  host.match.snapshotFor('host').room.players.find((player) => player.name === name)!

describe('Away', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('keeps the place of a guest who loses the connection', () => {
    const { net, host } = startGame()
    net.hub.disconnect('g1')
    net.step(2)
    expect(playerNamed(host, 'Alice')).toMatchObject({ presence: 'away', controller: 'human', camp: 1 })
  })

  it('passes the Camp under a Bot after 60 s and gives it back on return', () => {
    const { net, host, guest } = startGame()
    net.hub.disconnect('g1')
    net.step(Math.floor(AWAY_TO_BOT_MS / 100) - 5)
    expect(playerNamed(host, 'Alice').controller).toBe('human')
    net.step(10)
    expect(playerNamed(host, 'Alice').controller).toBe('bot')
    net.hub.reconnect('g1')
    net.step(3)
    expect(playerNamed(host, 'Alice')).toMatchObject({ presence: 'connected', controller: 'human' })
    expect(selfOf(guest).controller).toBe('human')
  })

  it('ignores Orders from a Camp that is under a Bot', () => {
    const { net, host, guest } = startGame()
    net.hub.disconnect('g1')
    net.step(Math.floor(AWAY_TO_BOT_MS / 100) + 2)
    const units = net.drivers[0]!.simulation!.snapshot().units.filter((unit) => unit.camp === 1)
    host.match.submitOrder(playerNamed(host, 'Alice').id, net.order(units.map((unit) => unit.id)))
    net.advanceGame(2)
    expect(net.drivers[0]!.simulation!.orderLog.filter((entry) => entry.order.kind === 'move')).toHaveLength(0)
    expect(guest.state.current.error).toBe('hostAway')
  })

  it('has a real Bot play for an absent Camp, and hands the Camp back on return', () => {
    const { net, host } = startGame()
    net.hub.disconnect('g1')
    net.step(Math.floor(AWAY_TO_BOT_MS / 100) + 2)
    const sim = net.drivers[0]!.simulation!
    const buildingsOf = () => sim.snapshot().buildings.filter((building) => building.camp === 1).length
    const before = buildingsOf()
    net.advanceGame(900)
    expect(buildingsOf()).toBeGreaterThan(before)
    expect(sim.orderLog.map((entry) => entry.order.kind)).toContain('control')
    net.hub.reconnect('g1')
    net.step(3)
    expect(playerNamed(host, 'Alice').controller).toBe('human')
    net.advanceGame(1)
    expect(sim.orderLog.filter((entry) => entry.order.kind === 'control')).toHaveLength(2)
  })

  it('refuses a control Order from a player: only the Hôte hands Camps to Bots', () => {
    const { net, host } = startGame()
    host.match.submitOrder(playerNamed(host, 'Alice').id, { kind: 'control', bot: 'hard' })
    net.advanceGame(2)
    expect(net.drivers[0]!.simulation!.orderLog).toHaveLength(0)
  })

  it('lets the owner of a Lien de reprise take the place from another device', () => {
    const { net, host, guest } = startGame()
    const other = net.joinAs('phone', 'token-1', 'Alice (phone)')
    net.step(3)
    expect(guest.state.current.error).toBe('replaced')
    expect(selfOf(other)).toMatchObject({ name: 'Alice', camp: 1, role: 'player' })
    expect(host.match.snapshotFor('host').room.players).toHaveLength(2)
  })

  it('does not give a place to a token it never issued', () => {
    const { net, host } = startGame()
    const newcomer = net.joinAs('late', 'unknown-token', 'Late')
    net.step(3)
    expect(selfOf(newcomer).role).toBe('spectator')
    expect(host.match.snapshotFor('host').room.players.filter((player) => player.role === 'player')).toHaveLength(2)
    expect(lobbyOf(newcomer).phase).toBe('playing')
  })

  it('takes a guest who leaves the Lobby off the roster', () => {
    const net = createTestNetwork()
    const host = net.startHost()
    net.joinAs('g1', 't1')
    net.step(2)
    net.hub.disconnect('g1')
    net.step(2)
    expect(host.match.snapshotFor('host').room.players).toHaveLength(1)
  })
})
