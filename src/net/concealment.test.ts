import { describe, expect, it } from 'vitest'
import { UNITS } from '../content/units'
import { takeSnapshot } from '../sim/simulation'
import { ARENA_CENTER, at, makeArena } from '../sim/testHelpers'
import { snapshotFor } from './visibility'

const setup = () => {
  const arena = makeArena({
    camps: [
      { factionId: 'illusionists', bot: null },
      { factionId: 'burrowers', bot: null },
    ],
  })
  Object.assign(arena.world.camps[0]!, { tier: 3, crystal: 500 })
  return arena
}

describe('snapshotFor: Illusions', () => {
  it('shows an Illusion to its rivals as a healthy real unit, and to its owner for what it is', () => {
    const arena = setup()
    const original = arena.spawn(0, 'shooter', at(ARENA_CENTER, 0, 0))
    arena.tick(1, [{ order: { kind: 'ability', ability: 'mirror-image', unitId: original.id }, camp: 0 }])
    const copy = arena.world.units.find((unit) => unit.illusionUntil > 0)!
    arena.spawn(1, 'shooter', at(copy.tile, 2, 0))
    const full = takeSnapshot(arena.world)
    const mine = snapshotFor(full, { kind: 'camp', camp: 0 }, arena.world.map).units.find((unit) => unit.id === copy.id)!
    const seen = snapshotFor(full, { kind: 'camp', camp: 1 }, arena.world.map).units.find((unit) => unit.id === copy.id)!
    expect(mine).toMatchObject({ illusion: true, hp: 1 })
    expect(seen).toMatchObject({ illusion: false, hp: UNITS.shooter.hp, shield: UNITS.shooter.shield })
    expect(JSON.stringify(seen)).not.toContain('illusionUntil')
  })

  it('lets a Spectateur see through it', () => {
    const arena = setup()
    const original = arena.spawn(0, 'shooter', at(ARENA_CENTER, 0, 0))
    arena.tick(1, [{ order: { kind: 'ability', ability: 'mirror-image', unitId: original.id }, camp: 0 }])
    const full = snapshotFor(takeSnapshot(arena.world), { kind: 'full' }, arena.world.map)
    expect(full.units.filter((unit) => unit.illusion)).toHaveLength(2)
  })
})

describe('snapshotFor: buried units', () => {
  const buried = () => {
    const arena = setup()
    const mole = arena.spawn(1, 'burrower', ARENA_CENTER)
    arena.tick(1, [{ order: { kind: 'burrow', unitIds: [mole.id], burrowed: true }, camp: 1 }])
    return { arena, mole }
  }

  it('hides a buried unit from a rival that sees its Case but does not detect it', () => {
    const { arena, mole } = buried()
    arena.spawn(0, 'shooter', at(ARENA_CENTER, 3, 0))
    const view = snapshotFor(takeSnapshot(arena.world), { kind: 'camp', camp: 0 }, arena.world.map)
    expect(view.units.some((unit) => unit.id === mole.id)).toBe(false)
  })

  it('shows it to its owner and to a Spectateur', () => {
    const { arena, mole } = buried()
    const full = takeSnapshot(arena.world)
    expect(snapshotFor(full, { kind: 'camp', camp: 1 }, arena.world.map).units.some((unit) => unit.id === mole.id)).toBe(true)
    expect(snapshotFor(full, { kind: 'full' }, arena.world.map).units.some((unit) => unit.id === mole.id)).toBe(true)
  })

  it('shows it once a detector or a neighbour unmasks it', () => {
    const { arena, mole } = buried()
    arena.spawn(0, 'drone', at(ARENA_CENTER, 4, 0))
    const detected = snapshotFor(takeSnapshot(arena.world), { kind: 'camp', camp: 0 }, arena.world.map).units.find(
      (unit) => unit.id === mole.id,
    )
    expect(detected).toMatchObject({ burrowed: true, detectedBy: [] })
  })

  it('shows it again as soon as it surfaces', () => {
    const { arena, mole } = buried()
    arena.spawn(0, 'shooter', at(ARENA_CENTER, 3, 0))
    arena.tick(1, [{ order: { kind: 'burrow', unitIds: [mole.id], burrowed: false }, camp: 1 }])
    const view = snapshotFor(takeSnapshot(arena.world), { kind: 'camp', camp: 0 }, arena.world.map)
    expect(view.units.find((unit) => unit.id === mole.id)?.burrowed).toBe(false)
  })

  it('does not leak the rival cooldowns', () => {
    const { arena } = buried()
    arena.world.camps[1]!.abilityReadyAt = [500, 500]
    const view = snapshotFor(takeSnapshot(arena.world), { kind: 'camp', camp: 0 }, arena.world.map)
    expect(view.camps[1]!.abilityCooldowns).toEqual([0, 0])
  })
})
