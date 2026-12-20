import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReplayRecord } from '../shared/replay'
import { verifyReplay } from '../sim/replay'
import { createTestNetwork } from './netKit'
import { indexedDbReplays, REPLAY_KEEP } from './replayStore'

const finishedGame = () => {
  const net = createTestNetwork()
  const host = net.startHost('Olivier')
  const guest = net.joinAs('g1', 'token-1', 'Alice')
  net.step(2)
  host.session.act({ kind: 'configure', changes: { duration: 5 } })
  host.session.act({ kind: 'setFaction', factionId: 'swarm' })
  host.session.act({ kind: 'addBot' })
  net.step(2)
  guest.session.act({ kind: 'setFaction', factionId: 'burrowers' })
  guest.session.act({ kind: 'setReady', ready: true })
  net.step(2)
  host.session.act({ kind: 'start' })
  net.step(2)
  const units = net.drivers[0]!.simulation!.snapshot()
    .units.filter((unit) => unit.camp === 0)
    .map((unit) => unit.id)
  host.session.sendOrder(net.order(units))
  net.step(2)
  net.fastForward(3100)
  net.step(2)
  return Object.assign(net, { guest })
}

describe('Replay recording', () => {
  beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }))
  afterEach(() => void vi.useRealTimers())

  it('records exactly one Replay when the game ends, with Seed, setup and Orders', () => {
    const net = finishedGame()
    expect(net.replays).toHaveLength(1)
    const [record] = net.replays as [ReplayRecord]
    expect(record.camps.map((camp) => camp.factionId)).toEqual(['swarm', 'burrowers', expect.any(String)])
    expect(record.camps.map((camp) => camp.name).slice(0, 2)).toEqual(['Olivier', 'Alice'])
    expect(record.orders.some((entry) => entry.order.kind === 'move')).toBe(true)
    expect(record.endTick).toBeGreaterThan(0)
  })

  it('hands the Replay to every guest once, identical to the host copy', () => {
    const net = finishedGame()
    net.step(6)
    expect(net.guestReplays).toHaveLength(1)
    expect(net.guestReplays[0]).toEqual(net.replays[0])
    expect(net.guest.state.current.snapshot).not.toHaveProperty('replay')
  })

  it('plays back to the very same final state hash', () => {
    const [record] = finishedGame().replays as [ReplayRecord]
    const verdict = verifyReplay(record)
    expect(verdict).toMatchObject({ matches: true, tick: record.endTick })
  })

  it('detects a drift when an Order is altered', () => {
    const [record] = finishedGame().replays as [ReplayRecord]
    const tampered = { ...record, orders: record.orders.filter((entry) => entry.order.kind !== 'move') }
    expect(verifyReplay(tampered).matches).toBe(false)
  })
})

describe('Replay store', () => {
  const sample = (savedAt: number): ReplayRecord => ({
    version: 1,
    id: `replay-${savedAt}`,
    savedAt,
    seed: 1,
    bodyId: 'cinder-moon',
    duration: 5,
    camps: [],
    orders: [],
    endTick: 10,
    finalHash: 7,
    winner: null,
    reason: 'points',
  })

  it('lists newest first, removes one and keeps only the most recent ones', async () => {
    const store = indexedDbReplays()
    for (let i = 0; i < REPLAY_KEEP + 3; i++) await store.save(sample(1000 + i))
    const listed = await store.list()
    expect(listed).toHaveLength(REPLAY_KEEP)
    expect(listed[0]!.savedAt).toBe(1000 + REPLAY_KEEP + 2)
    await store.remove(listed[0]!.id)
    expect((await store.list()).length).toBe(REPLAY_KEEP - 1)
  })
})
