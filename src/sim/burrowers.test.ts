import { describe, expect, it } from 'vitest'
import { UNITS } from '../content/units'
import { tileIndex } from '../shared/hexMap'
import { isDetectedBy } from './detection'
import { ARENA_CENTER, at, makeArena } from './testHelpers'

const duel = () =>
  makeArena({
    camps: [
      { factionId: 'burrowers', bot: null },
      { factionId: 'aerians', bot: null },
    ],
  })

const dig = (ids: number[], burrowed = true) => ({ order: { kind: 'burrow' as const, unitIds: ids, burrowed }, camp: 0 })

describe('Fouisseurs: Couche souterraine', () => {
  it('buries a unit, which then holds the underground Case instead of the ground one', () => {
    const arena = duel()
    const mole = arena.spawn(0, 'burrower', ARENA_CENTER)
    arena.tick(1, [dig([mole.id])])
    expect(mole.burrowed).toBe(true)
    const index = tileIndex(arena.world.map, mole.tile)
    expect(arena.world.reserved.has(index)).toBe(false)
    expect(arena.world.undergroundReserved.get(index)).toBe(mole.id)
    const walker = arena.spawn(0, 'infantry', mole.tile)
    expect(arena.world.reserved.get(index)).toBe(walker.id)
  })

  it('cannot be targeted or attack while buried', () => {
    const arena = duel()
    const mole = arena.spawn(0, 'burrower', ARENA_CENTER)
    arena.tick(1, [dig([mole.id])])
    const shooter = arena.spawn(1, 'shooter', at(ARENA_CENTER, 3, 0))
    const prey = arena.spawn(1, 'worker', at(ARENA_CENTER, 3, -1))
    mole.stance = 'defensive'
    arena.tick(60)
    expect(mole.hp).toBe(UNITS.burrower.hp)
    expect(shooter.target).toBeNull()
    expect(prey.hp).toBe(UNITS.worker.hp)
  })

  it('is revealed by immediate proximity, not by distance 2', () => {
    const arena = duel()
    const mole = arena.spawn(0, 'burrower', ARENA_CENTER)
    arena.tick(1, [dig([mole.id])])
    arena.spawn(1, 'infantry', at(ARENA_CENTER, 2, 0))
    expect(isDetectedBy(arena.world, mole, 1)).toBe(false)
    arena.spawn(1, 'worker', at(ARENA_CENTER, 1, 0))
    expect(isDetectedBy(arena.world, mole, 1)).toBe(true)
  })

  it('is revealed by a detector within its range', () => {
    const arena = duel()
    const mole = arena.spawn(0, 'burrower', ARENA_CENTER)
    arena.tick(1, [dig([mole.id])])
    arena.spawn(1, 'drone', at(ARENA_CENTER, 4, 0))
    expect(isDetectedBy(arena.world, mole, 1)).toBe(true)
    expect(isDetectedBy(arena.world, mole, 0)).toBe(true)
  })

  it('lets a Camp that detects it shoot the buried unit', () => {
    const arena = duel()
    const mole = arena.spawn(0, 'burrower', ARENA_CENTER)
    arena.tick(1, [dig([mole.id])])
    arena.spawn(1, 'drone', at(ARENA_CENTER, 3, 0))
    arena.tick(40)
    expect(mole.hp).toBeLessThan(UNITS.burrower.hp)
  })

  it('surfaces on its own for a visible enemy and strikes with the ambush bonus', () => {
    const arena = duel()
    const mole = arena.spawn(0, 'burrower', ARENA_CENTER)
    arena.tick(1, [dig([mole.id])])
    const victim = arena.spawn(1, 'infantry', at(ARENA_CENTER, 2, 0))
    arena.tick(4)
    expect(mole.burrowed).toBe(false)
    arena.tick(20)
    const normal = UNITS.burrower.attack!.damage
    const ambushed = Math.floor((normal * (100 + 100 + 50)) / 100)
    expect(UNITS.infantry.hp - victim.hp).toBeGreaterThanOrEqual(Math.floor((ambushed * 125) / 100) - UNITS.infantry.armor)
  })

  it('applies the bonus to the first shot only', () => {
    const arena = duel()
    const mole = arena.spawn(0, 'burrower', ARENA_CENTER)
    arena.tick(1, [dig([mole.id])])
    const victim = arena.spawn(1, 'infantry', at(ARENA_CENTER, 1, 0))
    arena.tick(1)
    const first = UNITS.infantry.hp - victim.hp
    const afterFirst = victim.hp
    for (let waited = 0; victim.hp === afterFirst && waited < 40; waited++) arena.tick(1)
    const second = afterFirst - victim.hp
    expect(mole.ambushUntil).toBe(0)
    expect(first).toBeGreaterThan(second * 2)
  })

  it('travels underground, passing under ground units', () => {
    const arena = duel()
    const mole = arena.spawn(0, 'burrower', at(ARENA_CENTER, -3, 0))
    arena.tick(1, [dig([mole.id])])
    arena.spawn(0, 'infantry', at(ARENA_CENTER, -1, 0))
    arena.tick(1, [{ order: { kind: 'move', unitIds: [mole.id], target: at(ARENA_CENTER, 3, 0) }, camp: 0 }])
    arena.tick(120)
    expect(mole.tile).toEqual(at(ARENA_CENTER, 3, 0))
    expect(mole.burrowed).toBe(true)
  })

  it('refuses to surface on a Case held by a ground unit', () => {
    const arena = duel()
    const mole = arena.spawn(0, 'burrower', ARENA_CENTER)
    arena.tick(1, [dig([mole.id])])
    arena.spawn(0, 'infantry', ARENA_CENTER)
    arena.world.events = []
    arena.tick(1, [dig([mole.id], false)])
    expect(mole.burrowed).toBe(true)
    expect(arena.world.events.map((event) => event.reason)).toEqual(['tile-occupied'])
  })

  it('ignores units that cannot burrow', () => {
    const arena = duel()
    const soldier = arena.spawn(0, 'infantry', ARENA_CENTER)
    arena.world.events = []
    arena.tick(1, [dig([soldier.id])])
    expect(soldier.burrowed).toBe(false)
    expect(arena.world.events.map((event) => event.reason)).toEqual(['invalid'])
  })
})

describe('Essaim: régénération', () => {
  const hurt = (factionId: string) => {
    const arena = makeArena({
      camps: [
        { factionId, bot: null },
        { factionId: 'guardians', bot: null },
      ],
    })
    const unit = arena.spawn(0, 'infantry', ARENA_CENTER)
    unit.hp = 20
    return { arena, unit }
  }

  it('heals units over time', () => {
    const { arena, unit } = hurt('swarm')
    arena.tick(100)
    expect(unit.hp).toBe(30)
  })

  it('never heals above the maximum', () => {
    const { arena, unit } = hurt('swarm')
    unit.hp = UNITS.infantry.hp - 1
    arena.tick(200)
    expect(unit.hp).toBe(UNITS.infantry.hp)
  })

  it('leaves other Factions without regeneration', () => {
    const { arena, unit } = hurt('aerians')
    arena.tick(100)
    expect(unit.hp).toBe(20)
  })
})

describe('Aériens et Artilleurs: passifs', () => {
  it('makes air units of the Aériens faster', () => {
    const fly = (factionId: string) => {
      const arena = makeArena({
        camps: [
          { factionId, bot: null },
          { factionId: 'guardians', bot: null },
        ],
      })
      const ship = arena.spawn(0, 'drone', ARENA_CENTER)
      arena.tick(1, [{ order: { kind: 'move', unitIds: [ship.id], target: at(ARENA_CENTER, 12, 0) }, camp: 0 }])
      arena.tick(12)
      return ship.tile.q
    }
    expect(fly('aerians')).toBeGreaterThan(fly('swarm'))
  })

  it('extends the range of indirect fire for the Artilleurs', () => {
    const shell = (factionId: string) => {
      const arena = makeArena({
        camps: [
          { factionId, bot: null },
          { factionId: 'guardians', bot: null },
        ],
      })
      const gun = arena.spawn(0, 'mortar', ARENA_CENTER)
      gun.stance = 'defensive'
      const target = arena.spawn(1, 'worker', at(ARENA_CENTER, UNITS.mortar.attack!.range + 1, 0))
      arena.spawn(0, 'worker', at(ARENA_CENTER, UNITS.mortar.attack!.range, 0))
      arena.tick(30)
      return target.hp
    }
    expect(shell('artillerists')).toBeLessThan(UNITS.worker.hp)
    expect(shell('swarm')).toBe(UNITS.worker.hp)
  })
})
