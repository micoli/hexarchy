import { describe, expect, it } from 'vitest'
import type { ShotSnapshot } from '../shared/snapshot'
import { aimHeadings } from './aimHeadings'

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
