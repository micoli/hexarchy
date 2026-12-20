import { describe, expect, it } from 'vitest'
import type { Snapshot } from '../shared/snapshot'
import { currentAlerts, HQ_ALERT_TICKS, INITIAL_ALERT_STATE, nextAlertState } from './alerts'

const snapshot = (tick: number, hqHp: number, hazards: Snapshot['hazards'] = []): Snapshot => ({
  tick,
  camps: [],
  units: [],
  buildings: [
    {
      id: 0,
      camp: 0,
      kind: 'hq',
      tile: { q: 1, r: 1 },
      complete: true,
      buildProgress: 0,
      queue: [],
      produceProgress: 0,
      rally: null,
      hp: hqHp,
      shield: 0,
    },
  ],
  deposits: [],
  fog: [],
  shots: [],
  blasts: [],
  hazards,
  outcome: null,
})

describe('alerts', () => {
  it('warns about an attack on the QG when its hull drops, for a few seconds', () => {
    let state = nextAlertState(INITIAL_ALERT_STATE, snapshot(1, 1500), 0)
    expect(currentAlerts(state, snapshot(1, 1500), false)).toEqual([])
    state = nextAlertState(state, snapshot(2, 1480), 0)
    expect(currentAlerts(state, snapshot(2, 1480), false)).toEqual([{ kind: 'hq-attacked' }])
    expect(currentAlerts(state, snapshot(2 + HQ_ALERT_TICKS + 1, 1480), false)).toEqual([])
  })

  it('announces the Danger environnemental with a countdown, then as active', () => {
    const imminent = snapshot(10, 1500, [
      { id: 0, tile: { q: 3, r: 3 }, radius: 4, kind: 'lightning-storm', phase: 'alert', ticksLeft: 295 },
    ])
    expect(currentAlerts(INITIAL_ALERT_STATE, imminent, false)).toEqual([
      { kind: 'hazard-imminent', seconds: 30, hazard: 'lightning-storm' },
    ])
    const active = snapshot(10, 1500, [{ id: 0, tile: { q: 3, r: 3 }, radius: 4, kind: 'lightning-storm', phase: 'active', ticksLeft: 50 }])
    expect(currentAlerts(INITIAL_ALERT_STATE, active, false)).toEqual([{ kind: 'hazard-active', hazard: 'lightning-storm' }])
  })

  it('gives a Spectateur the hazard but never an HQ alert', () => {
    const state = { hqHp: 1500, hqAttackedUntil: 999 }
    expect(currentAlerts(state, snapshot(5, 1400), true)).toEqual([])
  })
})
