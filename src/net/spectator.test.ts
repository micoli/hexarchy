import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
  net.advanceGame(2)
  net.step(2)
  return { net, host, guest }
}

describe('Spectateur, chat and Ping', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('makes a late arrival a Spectateur who sees the whole game', () => {
    const { net } = startGame()
    const late = net.joinAs('late', 'token-late', 'Late')
    net.step(3)
    expect(selfOf(late)).toMatchObject({ role: 'spectator', camp: null })
    expect(late.state.current.snapshot!.game!.camps).toHaveLength(2)
  })

  it('lets a late arrival play the next game', () => {
    const { net, host } = startGame()
    const late = net.joinAs('late', 'token-late', 'Late')
    net.step(3)
    host.session.act({ kind: 'backToLobby' })
    net.step(3)
    expect(lobbyOf(late).phase).toBe('lobby')
    expect(selfOf(late).role).toBe('player')
  })

  it('shows chat to everyone, and keeps Spectateur chat away from the living', () => {
    const { net, host, guest } = startGame()
    const late = net.joinAs('late', 'token-late', 'Late')
    net.step(3)
    guest.session.act({ kind: 'chat', text: 'hello' })
    late.session.act({ kind: 'chat', text: 'psst' })
    net.step(3)
    expect(host.match.snapshotFor('host').room.chat.map((message) => message.text)).toEqual(['hello'])
    expect(lobbyOf(guest).chat.map((message) => message.text)).toEqual(['hello'])
    expect(lobbyOf(late).chat.map((message) => message.text)).toEqual(['hello', 'psst'])
  })

  it('turns an eliminated Camp into a Spectateur with complete vision and no chat towards the living', () => {
    const { net, host, guest } = startGame()
    const sim = net.drivers[0]!.simulation!
    const snapshot = sim.snapshot()
    net.deps.createDriver // keep the factory referenced for clarity of the setup
    const eliminated = {
      ...snapshot,
      tick: snapshot.tick + 1,
      camps: snapshot.camps.map((camp) => (camp.id === 1 ? { ...camp, eliminated: true } : camp)),
    }
    host.match.receiveFrame({ snapshot: eliminated, events: [], applied: [], hash: 0 })
    net.step(3)
    guest.session.act({ kind: 'chat', text: 'gg' })
    net.step(3)
    expect(selfOf(guest).eliminated).toBe(true)
    expect(host.match.snapshotFor('host').room.chat).toHaveLength(0)
    expect(lobbyOf(guest).chat.map((message) => message.text)).toEqual(['gg'])
  })

  it('shows a Ping to everyone and expires it', () => {
    const { net, host, guest } = startGame()
    guest.session.act({ kind: 'ping', tile: { q: 3, r: 4 } })
    net.step(3)
    expect(host.match.snapshotFor('host').room.pings).toEqual([expect.objectContaining({ tile: { q: 3, r: 4 } })])
    net.step(60)
    expect(lobbyOf(guest).pings).toHaveLength(0)
  })

  it('refuses a Ping from a Spectateur and trims chat', () => {
    const { net, host } = startGame()
    const late = net.joinAs('late', 'token-late', 'Late')
    net.step(3)
    late.session.act({ kind: 'ping', tile: { q: 1, r: 1 } })
    host.session.act({ kind: 'chat', text: `   ${'x'.repeat(500)}  ` })
    net.step(3)
    expect(host.match.snapshotFor('host').room.pings).toHaveLength(0)
    expect(host.match.snapshotFor('host').room.chat[0]!.text).toHaveLength(200)
  })
})
