import { describe, expect, it } from 'vitest'
import { ABILITIES } from '../content/abilities'
import { COMBAT_RULES } from '../content/combat'
import { activeAbilitiesOf, FACTIONS } from '../content/factions'
import { UNITS } from '../content/units'
import type { Order } from '../shared/orders'
import { dealDamage, removeUnit } from './combat'
import { ARENA_CENTER, at, makeArena } from './testHelpers'
import { findUnit, type World } from './world'

const camps = (factionId: string, rival = 'guardians') => [
  { factionId, bot: null },
  { factionId: rival, bot: null },
]

const prepared = (factionId: string, rival?: string) => {
  const arena = makeArena({ camps: camps(factionId, rival) })
  Object.assign(arena.world.camps[0]!, { tier: 3, crystal: 1000 })
  return arena
}

const hq = (world: World, camp: number) => world.buildings.find((building) => building.camp === camp && building.kind === 'hq')!

const cast = (arena: ReturnType<typeof prepared>, ability: Order & { kind: 'ability' }) => {
  arena.world.events = []
  arena.tick(1, [{ order: ability, camp: 0 }])
  return arena.world.events.map((event) => event.reason)
}

const orderFor = (
  arena: ReturnType<typeof prepared>,
  id: (typeof ABILITIES)[keyof typeof ABILITIES]['id'],
): Order & { kind: 'ability' } => {
  if (ABILITIES[id].target === 'unit') {
    const fighter = arena.spawn(0, 'shooter', at(hq(arena.world, 0).tile, 2, 1))
    return { kind: 'ability', ability: id, unitId: fighter.id }
  }
  return { kind: 'ability', ability: id, tile: at(hq(arena.world, 0).tile, 2, 1) }
}

const ACTIVES = FACTIONS.flatMap((faction) => activeAbilitiesOf(faction.id).map((id) => [faction.id, id] as const))

describe('active Capacités: cost, recharge, targeting', () => {
  it('gives every Faction a passive and two actives', () => {
    for (const faction of FACTIONS) {
      expect(faction.abilities).toHaveLength(3)
      expect(activeAbilitiesOf(faction.id)).toHaveLength(2)
    }
  })

  it.each(ACTIVES)('%s: %s spends its Cristal and starts its recharge', (factionId, id) => {
    const arena = prepared(factionId)
    const before = arena.world.camps[0]!.crystal
    expect(cast(arena, orderFor(arena, id))).toEqual([])
    expect(arena.world.camps[0]!.crystal).toBe(before - ABILITIES[id].crystal)
    const slot = activeAbilitiesOf(factionId).indexOf(id)
    expect(arena.world.camps[0]!.abilityReadyAt[slot]).toBe(arena.world.tick + ABILITIES[id].cooldownTicks)
  })

  it.each(ACTIVES)('%s: %s refuses a second cast during the recharge, then works again', (factionId, id) => {
    const arena = prepared(factionId)
    const order = orderFor(arena, id)
    cast(arena, order)
    expect(cast(arena, order)).toEqual(['on-cooldown'])
    arena.tick(ABILITIES[id].cooldownTicks)
    expect(cast(arena, order)).toEqual([])
  })

  it.each(ACTIVES)('%s: %s needs the Cristal and the Palier', (factionId, id) => {
    const poor = prepared(factionId)
    poor.world.camps[0]!.crystal = ABILITIES[id].crystal - 1
    expect(cast(poor, orderFor(poor, id))).toEqual(['insufficient-resources'])
    const low = prepared(factionId)
    low.world.camps[0]!.tier = ABILITIES[id].tier - 1
    expect(cast(low, orderFor(low, id))).toEqual(['tier-locked'])
  })

  it('refuses another Faction ability, an unseen Case and a foreign unit', () => {
    const arena = prepared('aerians')
    expect(cast(arena, { kind: 'ability', ability: 'barrage', tile: at(hq(arena.world, 0).tile, 2, 1) })).toEqual(['invalid'])
    expect(cast(arena, { kind: 'ability', ability: 'air-strike', tile: at(ARENA_CENTER, 0, 0) })).toEqual(['invalid'])
    const mirror = prepared('illusionists')
    const foreign = mirror.spawn(1, 'shooter', at(hq(mirror.world, 0).tile, 2, 1))
    expect(cast(mirror, { kind: 'ability', ability: 'mirror-image', unitId: foreign.id })).toEqual(['invalid'])
  })

  it('exposes the recharge in the Instantané, counting down to zero', () => {
    const arena = prepared('guardians')
    cast(arena, orderFor(arena, 'shield-surge'))
    const slot = 0
    const cooldown = () => arena.world.camps[0]!.abilityReadyAt[slot]! - arena.world.tick
    expect(cooldown()).toBe(ABILITIES['shield-surge'].cooldownTicks)
  })
})

describe('area effects', () => {
  it('hits enemies inside the radius only, and spares its own side', () => {
    const arena = prepared('artillerists')
    const inside = arena.spawn(1, 'infantry', at(hq(arena.world, 0).tile, 3, 1))
    const edge = arena.spawn(1, 'infantry', at(hq(arena.world, 0).tile, 2, 3))
    const outside = arena.spawn(1, 'infantry', at(hq(arena.world, 0).tile, 6, 0))
    const friend = arena.spawn(0, 'infantry', at(hq(arena.world, 0).tile, 2, 1))
    cast(arena, { kind: 'ability', ability: 'barrage', tile: at(hq(arena.world, 0).tile, 3, 1) })
    expect(inside.hp).toBeLessThan(UNITS.infantry.hp)
    expect(edge.hp).toBeLessThan(UNITS.infantry.hp)
    expect(outside.hp).toBe(UNITS.infantry.hp)
    expect(friend.hp).toBe(UNITS.infantry.hp)
  })

  it('lets an air strike hit flyers while a barrage cannot', () => {
    const strike = prepared('aerians')
    const flyer = strike.spawn(1, 'drone', at(hq(strike.world, 0).tile, 3, 1))
    cast(strike, { kind: 'ability', ability: 'air-strike', tile: flyer.tile })
    expect(flyer.hp).toBeLessThan(UNITS.drone.hp)
    const barrage = prepared('artillerists')
    const target = barrage.spawn(1, 'drone', at(hq(barrage.world, 0).tile, 3, 1))
    cast(barrage, { kind: 'ability', ability: 'barrage', tile: target.tile })
    expect(target.hp).toBe(UNITS.drone.hp)
  })

  it('adds Bouclier around the target for the Gardiens', () => {
    const arena = prepared('guardians')
    const unit = arena.spawn(0, 'infantry', at(hq(arena.world, 0).tile, 2, 1))
    cast(arena, { kind: 'ability', ability: 'shield-surge', tile: unit.tile })
    expect(unit.shield).toBe(100)
  })

  it('speeds up units under tailwind', () => {
    const arena = prepared('aerians')
    const plain = arena.spawn(0, 'infantry', at(hq(arena.world, 0).tile, 2, 1))
    const hasteTick = arena.world.tick
    cast(arena, { kind: 'ability', ability: 'tailwind', tile: plain.tile })
    expect(plain.hasteUntil).toBe(hasteTick + 1 + 100)
  })

  it('heals the Essaim within the molt and never above the maximum', () => {
    const arena = prepared('swarm')
    const hurt = arena.spawn(0, 'infantry', at(hq(arena.world, 0).tile, 2, 1))
    hurt.hp = 10
    cast(arena, { kind: 'ability', ability: 'molt', tile: hurt.tile })
    expect(hurt.hp).toBe(Math.min(UNITS.infantry.hp, 10 + 80))
  })

  it('spawns a brood inside the Zone d’influence, within the population cap', () => {
    const arena = prepared('swarm')
    const before = arena.world.units.length
    cast(arena, { kind: 'ability', ability: 'brood', tile: at(hq(arena.world, 0).tile, 2, 1) })
    expect(arena.world.units.filter((unit) => unit.kind === 'swarmling')).toHaveLength(4)
    expect(arena.world.units.length).toBe(before + 4)
    const far = prepared('swarm')
    expect(cast(far, { kind: 'ability', ability: 'brood', tile: at(hq(far.world, 0).tile, 6, 0) })).toEqual([])
    expect(cast(prepared('swarm'), { kind: 'ability', ability: 'brood', tile: at(ARENA_CENTER, 0, 0) })).toEqual(['invalid'])
  })
})

describe('Illusion', () => {
  const mirrored = () => {
    const arena = prepared('illusionists', 'aerians')
    const original = arena.spawn(0, 'shooter', at(hq(arena.world, 0).tile, 2, 1))
    cast(arena, { kind: 'ability', ability: 'mirror-image', unitId: original.id })
    const copies = arena.world.units.filter((unit) => unit.illusionUntil > 0)
    return { arena, original, copies }
  }

  it('drops free Illusions with 1 PV that do not count as population', () => {
    const { arena, original, copies } = mirrored()
    expect(copies).toHaveLength(2)
    expect(copies.every((copy) => copy.kind === original.kind && copy.hp === 1)).toBe(true)
    const popBefore = arena.world.units.filter((unit) => unit.illusionUntil === 0).length
    expect(popBefore).toBe(arena.world.units.length - 2)
  })

  it('lasts about 30 s, 50 % longer for the Illusionnistes', () => {
    const { arena, copies } = mirrored()
    const expected = Math.floor((COMBAT_RULES.illusionTicks * 150) / 100)
    expect(copies[0]!.illusionUntil - arena.world.tick).toBe(expected)
    arena.tick(expected - 2)
    expect(arena.world.units.some((unit) => unit.illusionUntil > 0)).toBe(true)
    arena.tick(3)
    expect(arena.world.units.some((unit) => unit.illusionUntil > 0)).toBe(false)
  })

  it('deals no damage', () => {
    const { arena, original, copies } = mirrored()
    removeUnit(arena.world, original)
    const victim = arena.spawn(1, 'worker', at(copies[0]!.tile, 1, 0))
    arena.tick(40)
    expect(victim.hp).toBe(UNITS.worker.hp)
  })

  it('is unmasked by the first hit it takes', () => {
    const { arena, copies } = mirrored()
    dealDamage(arena.world, copies[0]!, 1, 'kinetic', 1)
    arena.tick(1)
    expect(findUnit(arena.world, copies[0]!.id)).toBeUndefined()
    expect(findUnit(arena.world, copies[1]!.id)).toBeDefined()
  })

  it('is unmasked by a nearby detector, and not by a plain unit', () => {
    const { arena, copies } = mirrored()
    const near = at(copies[0]!.tile, 2, 0)
    arena.spawn(1, 'infantry', at(copies[0]!.tile, 6, 0))
    arena.tick(3)
    expect(arena.world.units.filter((unit) => unit.illusionUntil > 0)).toHaveLength(2)
    arena.spawn(1, 'drone', near)
    arena.tick(1)
    expect(arena.world.units.filter((unit) => unit.illusionUntil > 0).length).toBeLessThan(2)
  })

  it('gives no kill credit when destroyed', () => {
    const { arena, copies } = mirrored()
    arena.spawn(1, 'shooter', at(copies[0]!.tile, 3, 0))
    arena.tick(40)
    expect(arena.world.camps[1]!.kills).toBe(0)
  })

  it('summons a squad of Illusions on a Case', () => {
    const arena = prepared('illusionists')
    cast(arena, { kind: 'ability', ability: 'phantom-legion', tile: at(hq(arena.world, 0).tile, 2, 1) })
    expect(arena.world.units.filter((unit) => unit.illusionUntil > 0 && unit.kind === 'shooter')).toHaveLength(5)
  })
})
