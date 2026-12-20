import { describe, expect, it } from 'vitest'
import { createRng, deriveSeed } from './rng'

describe('rng', () => {
  it('replays the same sequence for the same seed', () => {
    const a = createRng(42)
    const b = createRng(42)
    expect(Array.from({ length: 20 }, () => a.next())).toEqual(Array.from({ length: 20 }, () => b.next()))
  })

  it('differs between seeds and stays in [0, 1)', () => {
    const rng = createRng(1)
    for (let i = 0; i < 1000; i++) {
      const value = rng.next()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
    expect(createRng(1).next()).not.toBe(createRng(2).next())
  })

  it('derives independent streams', () => {
    expect(deriveSeed(7, 0)).not.toBe(deriveSeed(7, 1))
    expect(deriveSeed(7, 0)).toBe(deriveSeed(7, 0))
  })
})
