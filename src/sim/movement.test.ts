import { describe, expect, it } from 'vitest'
import { RULES } from '../content/rules'
import { ARENA_CENTER, at, makeArena } from './testHelpers'

describe('path search budget', () => {
  it('spreads the A* searches of a large group over several Ticks until every unit has searched', () => {
    const arena = makeArena()
    const units = Array.from({ length: 30 }, (_, i) => arena.spawn(0, 'infantry', at(ARENA_CENTER, (i % 6) - 3, Math.floor(i / 6) - 2)))
    const target = at(ARENA_CENTER, 8, 6)
    arena.tick(1, [{ order: { kind: 'move', unitIds: units.map((unit) => unit.id), target }, camp: 0 }])
    const searched = units.filter((unit) => unit.path.length > 0 || unit.next !== null)
    expect(searched.length).toBeLessThanOrEqual(RULES.pathSearchesPerTick)
    expect(units.some((unit) => unit.pathPending)).toBe(true)

    arena.tick(Math.ceil(units.length / RULES.pathSearchesPerTick) + 1)
    expect(units.every((unit) => !unit.pathPending)).toBe(true)
  })
})
