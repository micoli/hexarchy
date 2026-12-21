import { describe, expect, it } from 'vitest'
import type { UnitSnapshot } from '../shared/snapshot'
import { pickBuilder } from './pickBuilder'

const worker = (id: number, q: number, constructing: boolean) => ({ id, kind: 'worker', tile: { q, r: 0 }, constructing }) as UnitSnapshot

const target = { q: 0, r: 0 }

describe('pickBuilder', () => {
  it('leaves a busy worker on its site when another one is free', () => {
    expect(pickBuilder([worker(1, 1, true), worker(2, 5, false)], [], target)?.id).toBe(2)
  })

  it('takes the nearest busy worker when none is free', () => {
    expect(pickBuilder([worker(1, 5, true), worker(2, 1, true)], [], target)?.id).toBe(2)
  })

  it('keeps to the selected workers', () => {
    expect(pickBuilder([worker(1, 1, false), worker(2, 5, true)], [2], target)?.id).toBe(2)
  })
})
