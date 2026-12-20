import { describe, expect, it } from 'vitest'
import { UNITS } from '../content/units'
import { hexDistance } from '../shared/hex'
import { ARENA_CENTER, at, makeArena, setTerrain } from './testHelpers'
import { isExploredBy, isVisibleTo } from './vision'

describe('Brouillard de guerre', () => {
  it('shows the Cases within the vision range of a unit, and no others', () => {
    const arena = makeArena()
    arena.spawn(0, 'shooter', ARENA_CENTER)
    const range = UNITS.shooter.vision
    expect(isVisibleTo(arena.world, 0, at(ARENA_CENTER, range, 0))).toBe(true)
    expect(isVisibleTo(arena.world, 0, at(ARENA_CENTER, range + 1, 0))).toBe(false)
    expect(isVisibleTo(arena.world, 1, ARENA_CENTER)).toBe(false)
  })

  it('moves the visible area with the unit and remembers what it saw', () => {
    const arena = makeArena()
    const scout = arena.spawn(0, 'drone', ARENA_CENTER)
    const seen = at(ARENA_CENTER, 2, 0)
    expect(isVisibleTo(arena.world, 0, seen)).toBe(true)
    arena.tick(1, [{ camp: 0, order: { kind: 'move', unitIds: [scout.id], target: at(ARENA_CENTER, -12, 0) } }])
    arena.tick(80)
    expect(hexDistance(scout.tile, seen)).toBeGreaterThan(UNITS.drone.vision)
    expect(isVisibleTo(arena.world, 0, seen)).toBe(false)
    expect(isExploredBy(arena.world, 0, seen)).toBe(true)
    expect(isExploredBy(arena.world, 1, seen)).toBe(false)
  })

  it('lets the Terrain change how far a unit sees', () => {
    const flat = makeArena()
    flat.spawn(0, 'shooter', ARENA_CENTER)
    const range = UNITS.shooter.vision
    const edge = at(ARENA_CENTER, range, 0)

    const ridge = makeArena()
    setTerrain(ridge.world, ARENA_CENTER, 'ridge')
    ridge.spawn(0, 'shooter', ARENA_CENTER)
    expect(isVisibleTo(ridge.world, 0, at(ARENA_CENTER, range + 1, 0))).toBe(true)

    const dust = makeArena()
    setTerrain(dust.world, ARENA_CENTER, 'dust')
    dust.spawn(0, 'shooter', ARENA_CENTER)
    expect(isVisibleTo(flat.world, 0, edge)).toBe(true)
    expect(isVisibleTo(dust.world, 0, edge)).toBe(false)
  })

  it('does not let a unit shoot or acquire what its Camp cannot see', () => {
    const arena = makeArena()
    const hunter = arena.spawn(0, 'infantry', ARENA_CENTER)
    const far = arena.spawn(1, 'worker', at(ARENA_CENTER, 12, 0))
    arena.tick(5)
    expect(hunter.target).toBeNull()
    expect(far.hp).toBe(UNITS.worker.hp)
  })
})
