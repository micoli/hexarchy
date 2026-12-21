import { describe, expect, it } from 'vitest'
import type { ShotSnapshot, UnitSnapshot } from '../shared/snapshot'
import { aimHeadings, workHeadings } from './aimHeadings'

const shot = (to: { q: number; r: number }): ShotSnapshot => ({ shooter: 7, camp: 0, from: { q: 0, r: 0 }, to, indirect: false })

describe('aimHeadings', () => {
  it('turns the shooter towards its target', () => {
    const headings = new Map<number, number>()
    aimHeadings(headings, [shot({ q: 2, r: 0 })])
    expect(headings.get(7)).toBeCloseTo(Math.PI / 2)
  })

  it('keeps the heading when the target shares the shooter Case', () => {
    const headings = new Map([[7, 1]])
    aimHeadings(headings, [shot({ q: 0, r: 0 })])
    expect(headings.get(7)).toBe(1)
  })
})

describe('workHeadings', () => {
  it('turns a worker towards what it mines or builds', () => {
    const headings = new Map<number, number>()
    workHeadings(headings, [{ id: 3, tile: { q: 0, r: 0 }, workTile: { q: -1, r: 0 } } as UnitSnapshot])
    expect(headings.get(3)).toBeCloseTo(-Math.PI / 2)
  })
})
