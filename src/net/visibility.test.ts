import { describe, expect, it } from 'vitest'
import type { Snapshot } from '../shared/snapshot'
import { snapshotFor } from './visibility'

const snapshot: Snapshot = {
  tick: 7,
  camps: [{ id: 0, ore: 1, crystal: 0, tier: 1, population: 1, populationCap: 10 }],
  units: [{ id: 0, camp: 0, kind: 'worker', tile: { q: 1, r: 1 }, next: null, progress: 0, duration: 0, carried: 0 }],
  buildings: [],
  deposits: [],
}

describe('snapshotFor', () => {
  it('returns the complete state for every Camp until the Brouillard de guerre exists', () => {
    expect(snapshotFor(snapshot, { kind: 'camp', camp: 0 })).toEqual(snapshot)
    expect(snapshotFor(snapshot, { kind: 'camp', camp: 1 })).toEqual(snapshot)
  })

  it('gives a Spectateur the complete state', () => {
    expect(snapshotFor(snapshot, { kind: 'full' })).toEqual(snapshot)
  })
})
