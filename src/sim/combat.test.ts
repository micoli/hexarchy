import { describe, expect, it } from 'vitest'
import { COMBAT_RULES, DAMAGE_MULTIPLIERS } from '../content/combat'
import { UNITS } from '../content/units'
import { dealDamage } from './combat'
import { ARENA_CENTER, at, makeArena, setTerrain, testPreset } from './testHelpers'
import { findUnit } from './world'

describe('damage multipliers', () => {
  it('makes a Bouclier weak to kinetic and strong against explosive', () => {
    expect(DAMAGE_MULTIPLIERS.kinetic.shield).toBeGreaterThan(100)
    expect(DAMAGE_MULTIPLIERS.explosive.shield).toBeLessThan(100)
  })

  it('applies the table to the armor class of the victim', () => {
    const arena = makeArena()
    const light = arena.spawn(1, 'infantry', ARENA_CENTER)
    const heavy = arena.spawn(1, 'titan', at(ARENA_CENTER, 3, 0))
    dealDamage(arena.world, light, 10, 'kinetic', 0)
    dealDamage(arena.world, heavy, 10, 'kinetic', 0)
    expect(UNITS.infantry.hp - light.hp).toBe(Math.floor((10 * DAMAGE_MULTIPLIERS.kinetic.light) / 100) - UNITS.infantry.armor)
    expect(UNITS.titan.hp - heavy.hp).toBe(Math.max(1, Math.floor((10 * DAMAGE_MULTIPLIERS.kinetic.heavy) / 100) - UNITS.titan.armor))
  })

  it('drains the Bouclier before the hull, with the shield column of the table', () => {
    const arena = makeArena()
    const warden = arena.spawn(1, 'warden', ARENA_CENTER)
    dealDamage(arena.world, warden, 20, 'kinetic', 0)
    expect(warden.shield).toBe(UNITS.warden.shield - Math.floor((20 * DAMAGE_MULTIPLIERS.kinetic.shield) / 100))
    expect(warden.hp).toBe(UNITS.warden.hp)
    dealDamage(arena.world, warden, 20, 'explosive', 0)
    expect(warden.shield).toBe(
      UNITS.warden.shield -
        Math.floor((20 * DAMAGE_MULTIPLIERS.kinetic.shield) / 100) -
        Math.floor((20 * DAMAGE_MULTIPLIERS.explosive.shield) / 100),
    )
  })

  it('lets the excess of a broken Bouclier through to the hull', () => {
    const arena = makeArena()
    const warden = arena.spawn(1, 'warden', ARENA_CENTER)
    dealDamage(arena.world, warden, 200, 'energy', 0)
    expect(warden.shield).toBe(0)
    expect(warden.hp).toBeLessThan(UNITS.warden.hp)
  })
})

describe('range and Couches', () => {
  it('hits a target in range and leaves one out of range alone', () => {
    const arena = makeArena()
    const shooter = arena.spawn(0, 'shooter', ARENA_CENTER)
    const near = arena.spawn(1, 'worker', at(ARENA_CENTER, 3, 0))
    arena.tick(30)
    expect(near.hp).toBeLessThan(UNITS.worker.hp)
    expect(shooter.hp).toBe(UNITS.shooter.hp)
  })

  it('does not fire beyond the range of the weapon when the target cannot be chased', () => {
    const arena = makeArena()
    const shooter = arena.spawn(0, 'shooter', ARENA_CENTER)
    shooter.stance = 'defensive'
    const far = arena.spawn(1, 'worker', at(ARENA_CENTER, 6, 0))
    arena.tick(40)
    expect(far.hp).toBe(UNITS.worker.hp)
  })

  it('keeps a ground-only weapon from touching the air Couche', () => {
    const arena = makeArena()
    arena.spawn(0, 'infantry', ARENA_CENTER)
    const drone = arena.spawn(1, 'drone', at(ARENA_CENTER, 1, 0))
    drone.stance = 'defensive'
    arena.tick(60)
    expect(drone.hp).toBe(UNITS.drone.hp)
  })

  it('lets a weapon that targets both Couches shoot a flyer', () => {
    const arena = makeArena()
    arena.spawn(0, 'shooter', ARENA_CENTER)
    const drone = arena.spawn(1, 'drone', at(ARENA_CENTER, 2, 0))
    drone.stance = 'defensive'
    arena.tick(30)
    expect(drone.hp).toBeLessThan(UNITS.drone.hp)
  })

  it('lets a flyer share a Case with a ground unit', () => {
    const arena = makeArena()
    arena.spawn(0, 'infantry', ARENA_CENTER)
    expect(() => arena.spawn(0, 'drone', ARENA_CENTER)).not.toThrow()
    expect(arena.world.airReserved.size).toBe(1)
  })

  it('stops direct fire behind a ridge but not when the shooter stands on high ground', () => {
    const arena = makeArena()
    setTerrain(arena.world, at(ARENA_CENTER, 2, 0), 'ridge')
    const shooter = arena.spawn(0, 'shooter', ARENA_CENTER)
    shooter.stance = 'defensive'
    const target = arena.spawn(1, 'worker', at(ARENA_CENTER, 4, 0))
    arena.tick(40)
    expect(target.hp).toBe(UNITS.worker.hp)
    setTerrain(arena.world, ARENA_CENTER, 'ridge')
    arena.tick(40)
    expect(target.hp).toBeLessThan(UNITS.worker.hp)
  })
})

describe('Tir indirect', () => {
  it('fires over a ridge and damages the Cases around the target', () => {
    const arena = makeArena()
    setTerrain(arena.world, at(ARENA_CENTER, 3, 0), 'ridge')
    const mortar = arena.spawn(0, 'mortar', ARENA_CENTER)
    mortar.stance = 'defensive'
    const target = arena.spawn(1, 'infantry', at(ARENA_CENTER, 5, 0))
    const bystander = arena.spawn(1, 'infantry', at(ARENA_CENTER, 6, 0))
    const outside = arena.spawn(1, 'infantry', at(ARENA_CENTER, 5, 3))
    for (const unit of [target, bystander, outside]) unit.stance = 'defensive'
    arena.tick(10)
    expect(target.hp).toBeLessThan(UNITS.infantry.hp)
    expect(bystander.hp).toBeLessThan(UNITS.infantry.hp)
    expect(bystander.hp).toBeGreaterThan(target.hp)
    expect(outside.hp).toBe(UNITS.infantry.hp)
  })

  it('cannot hit what stands inside its minimum range', () => {
    const arena = makeArena()
    const mortar = arena.spawn(0, 'mortar', ARENA_CENTER)
    mortar.stance = 'defensive'
    const close = arena.spawn(1, 'infantry', at(ARENA_CENTER, 2, 0))
    close.stance = 'defensive'
    arena.tick(60)
    expect(close.hp).toBe(UNITS.infantry.hp)
  })
})

describe('regeneration du Bouclier', () => {
  it('waits for the delay out of combat, then refills', () => {
    const arena = makeArena()
    const warden = arena.spawn(0, 'warden', ARENA_CENTER)
    dealDamage(arena.world, warden, 30, 'energy', 1)
    const damaged = warden.shield
    arena.tick(COMBAT_RULES.shieldRegenDelayTicks - 2)
    expect(warden.shield).toBe(damaged)
    arena.tick(10)
    expect(warden.shield).toBeGreaterThan(damaged)
    arena.tick(400)
    expect(warden.shield).toBe(UNITS.warden.shield)
  })
})

describe('Bouclier de zone des Gardiens', () => {
  const guardians = [
    { factionId: 'guardians', bot: null },
    { factionId: 'aerians', bot: null },
  ]

  it('absorbs the damage taken by an adjacent unit, then lets it through when exhausted', () => {
    const arena = makeArena({ camps: guardians })
    const hq = arena.world.buildings[0]!
    const generator = arena.world.buildings.find((building) => building.kind === 'hq')!
    expect(hq).toBe(generator)
    const tile = at(arena.world.starts[0]!, 2, 2)
    arena.world.buildings.push({ ...hq, id: 99, kind: 'shieldGenerator', tile, hp: 250, shield: 300, queue: [], rally: null })
    const guarded = arena.spawn(0, 'infantry', at(tile, 1, 0))
    const exposed = arena.spawn(0, 'infantry', at(tile, 3, 0))
    dealDamage(arena.world, guarded, 40, 'energy', 1)
    dealDamage(arena.world, exposed, 40, 'energy', 1)
    expect(guarded.hp).toBe(UNITS.infantry.hp)
    expect(exposed.hp).toBeLessThan(UNITS.infantry.hp)
    expect(arena.world.buildings.find((building) => building.id === 99)!.shield).toBe(260)
    dealDamage(arena.world, guarded, 400, 'energy', 1)
    expect(guarded.hp).toBeLessThan(UNITS.infantry.hp)
  })
})

describe('Stance and orders', () => {
  it('chases with the aggressive Stance and holds ground with the defensive one', () => {
    const arena = makeArena()
    const hunter = arena.spawn(0, 'infantry', ARENA_CENTER)
    const holder = arena.spawn(0, 'infantry', at(ARENA_CENTER, 0, 6))
    holder.stance = 'defensive'
    const prey = arena.spawn(1, 'worker', at(ARENA_CENTER, 4, 0))
    const preyNearHolder = arena.spawn(1, 'worker', at(ARENA_CENTER, 4, 6))
    arena.tick(80)
    expect(prey.hp).toBeLessThan(UNITS.worker.hp)
    expect(hunter.tile).not.toEqual(ARENA_CENTER)
    expect(preyNearHolder.hp).toBe(UNITS.worker.hp)
    expect(holder.tile).toEqual(at(ARENA_CENTER, 0, 6))
  })

  it('attack order chases a visible enemy even with the defensive Stance, and stop cancels it', () => {
    const arena = makeArena()
    const soldier = arena.spawn(0, 'infantry', ARENA_CENTER)
    const enemy = arena.spawn(1, 'worker', at(ARENA_CENTER, 4, 0))
    arena.tick(1, [{ camp: 0, order: { kind: 'stance', unitIds: [soldier.id], stance: 'defensive' } }])
    arena.tick(1, [{ camp: 0, order: { kind: 'attack', unitIds: [soldier.id], targetKind: 'unit', targetId: enemy.id } }])
    expect(soldier.order.kind).toBe('attack')
    arena.tick(60)
    expect(enemy.hp).toBeLessThan(UNITS.worker.hp)
    arena.tick(1, [{ camp: 0, order: { kind: 'stop', unitIds: [soldier.id] } }])
    expect(soldier.order.kind).toBe('none')
    expect(soldier.target).toBeNull()
  })

  it('refuses to attack something its Camp cannot see, or its own units', () => {
    const arena = makeArena()
    const soldier = arena.spawn(0, 'infantry', ARENA_CENTER)
    const hidden = arena.spawn(1, 'worker', at(ARENA_CENTER, 15, 0))
    const friend = arena.spawn(0, 'worker', at(ARENA_CENTER, 1, 0))
    arena.tick(1, [{ camp: 0, order: { kind: 'attack', unitIds: [soldier.id], targetKind: 'unit', targetId: hidden.id } }])
    arena.tick(1, [{ camp: 0, order: { kind: 'attack', unitIds: [soldier.id], targetKind: 'unit', targetId: friend.id } }])
    expect(soldier.order.kind).toBe('none')
    expect(arena.world.events.map((event) => event.reason)).toEqual(['invalid', 'invalid'])
  })

  it('A-move fights what it meets on the way and then goes on', () => {
    const arena = makeArena()
    const soldier = arena.spawn(0, 'shooter', ARENA_CENTER)
    const blocker = arena.spawn(1, 'worker', at(ARENA_CENTER, 4, 0))
    blocker.stance = 'defensive'
    const goal = at(ARENA_CENTER, 8, 0)
    arena.tick(1, [{ camp: 0, order: { kind: 'amove', unitIds: [soldier.id], target: goal } }])
    arena.tick(400)
    expect(findUnit(arena.world, blocker.id)).toBeUndefined()
    expect(soldier.tile).toEqual(goal)
    expect(soldier.order.kind).toBe('none')
  })

  it('does not let a plain move order shoot', () => {
    const arena = makeArena()
    const soldier = arena.spawn(0, 'shooter', ARENA_CENTER)
    const enemy = arena.spawn(1, 'worker', at(ARENA_CENTER, 3, 0))
    arena.tick(1, [{ camp: 0, order: { kind: 'move', unitIds: [soldier.id], target: at(ARENA_CENTER, 0, -5) } }])
    arena.tick(20)
    expect(enemy.hp).toBe(UNITS.worker.hp)
  })
})

describe('destruction, elimination and Victoire', () => {
  it('removes a destroyed unit and frees its Case', () => {
    const arena = makeArena()
    const victim = arena.spawn(1, 'worker', ARENA_CENTER)
    victim.hp = 1
    dealDamage(arena.world, victim, 50, 'kinetic', 0)
    arena.tick(1)
    expect(findUnit(arena.world, victim.id)).toBeUndefined()
    expect(arena.world.reserved.size).toBe(arena.world.units.length)
    expect(arena.world.camps[0]!.kills).toBe(1)
  })

  it('eliminates a Camp whose QG fell with nothing left to produce, and crowns the last one standing', () => {
    const arena = makeArena()
    const hq = arena.world.buildings.find((building) => building.camp === 1)!
    arena.spawn(1, 'infantry', at(ARENA_CENTER, 1, 0))
    hq.hp = 0
    arena.tick(1)
    const camp = arena.world.camps[1]!
    expect(camp.eliminated).toBe(true)
    expect(arena.world.units.some((unit) => unit.camp === 1)).toBe(false)
    expect(arena.world.outcome).toMatchObject({ reason: 'elimination', winner: 0 })
  })

  it('keeps a Camp alive while a Caserne still produces', () => {
    const arena = makeArena()
    const hq = arena.world.buildings.find((building) => building.camp === 1)!
    arena.world.buildings.push({ ...hq, id: 50, kind: 'barracks', tile: at(hq.tile, -2, 0), complete: true, queue: [] })
    hq.hp = 0
    arena.tick(1)
    expect(arena.world.camps[1]!.eliminated).toBe(false)
    expect(arena.world.outcome).toBeNull()
  })

  it('freezes the simulation once the game is decided', () => {
    const arena = makeArena()
    arena.world.buildings.find((building) => building.camp === 1)!.hp = 0
    arena.tick(2)
    expect(arena.world.outcome).not.toBeNull()
    expect(arena.world.camps[1]!.eliminated).toBe(true)
  })
})

describe('Victoire aux points', () => {
  it('goes to the Camp ahead on the weighted score when time is up', () => {
    const arena = makeArena({ preset: testPreset({ duration: 5 }) })
    arena.world.camps[0]!.crystalMined = 300
    arena.world.camps[0]!.kills = 4
    arena.world.camps[1]!.crystalMined = 100
    arena.world.endTick = 5
    arena.tick(6)
    const outcome = arena.world.outcome!
    expect(outcome.reason).toBe('points')
    expect(outcome.winner).toBe(0)
    const [first, second] = outcome.scores
    expect(first!.points).toBeGreaterThan(second!.points)
    expect(first!.crystal).toBe(300)
  })

  it('calls a draw when the scores are equal', () => {
    const arena = makeArena()
    arena.world.endTick = 3
    arena.tick(4)
    expect(arena.world.outcome).toMatchObject({ reason: 'points', winner: null })
  })

  it('weights Cristal 40, territory 30, kills 20 and buildings 10', async () => {
    const { SCORE_WEIGHTS } = await import('../content/combat')
    expect(SCORE_WEIGHTS).toEqual({ crystal: 40, territory: 30, kills: 20, buildings: 10 })
  })
})
