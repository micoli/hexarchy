import { describe, expect, it } from 'vitest'
import { takeSnapshot } from '../sim/simulation'
import { ARENA_CENTER, at, makeArena } from '../sim/testHelpers'
import { snapshotFor } from './visibility'

const scene = () => {
  const arena = makeArena()
  const watcher = arena.spawn(0, 'shooter', ARENA_CENTER)
  const near = arena.spawn(1, 'infantry', at(ARENA_CENTER, 3, 0))
  const far = arena.spawn(1, 'infantry', at(ARENA_CENTER, 14, 0))
  const snapshot = takeSnapshot(arena.world)
  return { arena, watcher, near, far, snapshot, map: arena.world.map }
}

describe('snapshotFor', () => {
  it('keeps every own unit and building', () => {
    const { snapshot, map } = scene()
    const view = snapshotFor(snapshot, { kind: 'camp', camp: 0 }, map)
    expect(view.units.filter((unit) => unit.camp === 0)).toHaveLength(snapshot.units.filter((unit) => unit.camp === 0).length)
    expect(view.buildings.filter((building) => building.camp === 0)).toHaveLength(1)
  })

  it('leaves out rival units and buildings outside the vision of the Camp', () => {
    const { snapshot, near, far, map } = scene()
    const view = snapshotFor(snapshot, { kind: 'camp', camp: 0 }, map)
    const ids = view.units.filter((unit) => unit.camp === 1).map((unit) => unit.id)
    expect(ids).toEqual([near.id])
    expect(ids).not.toContain(far.id)
    expect(view.buildings.filter((building) => building.camp === 1)).toEqual([])
    expect(JSON.stringify(view)).not.toContain(JSON.stringify(far.tile))
  })

  it('hides the resources and fog of the other Camps', () => {
    const { snapshot, map } = scene()
    const view = snapshotFor(snapshot, { kind: 'camp', camp: 0 }, map)
    expect(view.camps[0]!.ore).toBe(snapshot.camps[0]!.ore)
    expect(view.camps[1]).toMatchObject({ id: 1, ore: 0, crystal: 0, population: 0 })
    expect(view.fog[0]).not.toBeNull()
    expect(view.fog[1]).toBeNull()
  })

  it('shows rivals again as they walk into view, and forgets them as they leave', () => {
    const { arena, far, map } = scene()
    const visibleIds = () =>
      snapshotFor(takeSnapshot(arena.world), { kind: 'camp', camp: 0 }, map)
        .units.filter((unit) => unit.camp === 1)
        .map((unit) => unit.id)
    expect(visibleIds()).not.toContain(far.id)
    far.tile = at(ARENA_CENTER, 5, 0)
    arena.tick(1)
    expect(visibleIds()).toContain(far.id)
    far.tile = at(ARENA_CENTER, 15, 0)
    arena.tick(1)
    expect(visibleIds()).not.toContain(far.id)
  })

  it('only keeps shots a Camp can see', () => {
    const { arena, map } = scene()
    arena.world.shots = [
      { shooter: 1, camp: 1, from: at(ARENA_CENTER, 14, 0), to: at(ARENA_CENTER, 15, 0), indirect: false },
      { shooter: 1, camp: 1, from: at(ARENA_CENTER, 3, 0), to: ARENA_CENTER, indirect: false },
    ]
    const view = snapshotFor(takeSnapshot(arena.world), { kind: 'camp', camp: 0 }, map)
    expect(view.shots).toHaveLength(1)
  })

  it('remembers explored ground for Gisements but only what is explored', () => {
    const { arena, map } = scene()
    arena.world.deposits.push(
      { id: 1, tile: at(ARENA_CENTER, 2, 1), resource: 'ore', amount: 10 },
      { id: 2, tile: at(ARENA_CENTER, 15, 5), resource: 'ore', amount: 10 },
    )
    const view = snapshotFor(takeSnapshot(arena.world), { kind: 'camp', camp: 0 }, map)
    expect(view.deposits.map((deposit) => deposit.id)).toEqual([1])
  })

  it('gives a Spectateur the complete state, without fog', () => {
    const { snapshot, map } = scene()
    const view = snapshotFor(snapshot, { kind: 'full' }, map)
    expect(view.units).toEqual(snapshot.units)
    expect(view.buildings).toEqual(snapshot.buildings)
    expect(view.camps).toEqual(snapshot.camps)
    expect(view.fog.every((entry) => entry === null)).toBe(true)
  })
})
