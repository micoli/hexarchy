import { ABILITIES, type AbilityEffect } from '../content/abilities'
import { COMBAT_RULES } from '../content/combat'
import { activeAbilitiesOf, passivesOf } from '../content/factions'
import { UNITS, type UnitId } from '../content/units'
import { type Axial, hexDistance } from '../shared/hex'
import { tileIndex } from '../shared/hexMap'
import type { Order } from '../shared/orders'
import type { BlastKind } from '../shared/snapshot'
import { setBurrowed } from './burrow'
import { dealDamage, isHittable, removeUnit } from './combat'
import { isUnmaskedBy } from './detection'
import { nearestPassableTiles } from './pathfinding'
import { spawnUnit } from './production'
import { isVisibleTo } from './vision'
import { findUnit, isIllusion, isInInfluence, populationCapOf, populationOf, reject, type UnitState, type World } from './world'

type AbilityOrder = Extract<Order, { kind: 'ability' }>

const isTile = (tile: unknown): tile is Axial =>
  typeof tile === 'object' && tile !== null && Number.isInteger((tile as Axial).q) && Number.isInteger((tile as Axial).r)

const blast = (world: World, camp: number, tile: Axial, radius: number, kind: BlastKind) => {
  world.blasts.push({ camp, tile, radius, kind })
}

const within = (center: Axial, radius: number) => (entity: { tile: Axial }) => hexDistance(entity.tile, center) <= radius

const freeTiles = (world: World, center: Axial, count: number, air: boolean) =>
  nearestPassableTiles(world.map, center, count, (index) =>
    air ? world.airReserved.has(index) : world.obstacles.has(index) || world.reserved.has(index),
  )

const fadeIn = (world: World, camp: number, kind: UnitId, tile: Axial) => {
  const unit = spawnUnit(world, camp, kind, tile)
  unit.hp = 1
  unit.shield = 0
  const bonus = passivesOf(world.camps[camp]!.factionId).illusionDurationPercent ?? 0
  unit.illusionUntil = world.tick + Math.floor((COMBAT_RULES.illusionTicks * (100 + bonus)) / 100)
  return unit
}

const runEffect = (world: World, camp: number, effect: AbilityEffect, tile: Axial, target?: UnitState) => {
  const own = (entity: { camp: number }) => entity.camp === camp
  if (effect.kind === 'area-damage') {
    const enemies = [...world.units, ...world.buildings].filter(
      (entity) => !own(entity) && !world.camps[entity.camp]!.eliminated && within(tile, effect.radius)(entity),
    )
    for (const entity of enemies.filter((candidate) => isHittable(world, camp, effect.layers, candidate))) {
      dealDamage(world, entity, effect.damage, effect.type, camp)
    }
    blast(world, camp, tile, effect.radius, 'damage')
    return true
  }
  if (effect.kind === 'area-shield') {
    for (const entity of [...world.units, ...world.buildings].filter(
      (candidate) => own(candidate) && within(tile, effect.radius)(candidate),
    )) {
      entity.shield += effect.amount
    }
    blast(world, camp, tile, effect.radius, 'shield')
    return true
  }
  if (effect.kind === 'area-heal') {
    for (const unit of world.units.filter(
      (candidate) => own(candidate) && !isIllusion(candidate) && within(tile, effect.radius)(candidate),
    )) {
      unit.hp = Math.min(UNITS[unit.kind].hp, unit.hp + effect.amount)
    }
    blast(world, camp, tile, effect.radius, 'heal')
    return true
  }
  if (effect.kind === 'area-haste') {
    for (const unit of world.units.filter((candidate) => own(candidate) && within(tile, effect.radius)(candidate))) {
      unit.hasteUntil = world.tick + effect.ticks
    }
    blast(world, camp, tile, effect.radius, 'haste')
    return true
  }
  if (effect.kind === 'illusion-copies' && target) {
    const air = UNITS[target.kind].layer === 'air'
    for (const free of freeTiles(world, tile, effect.count, air)) fadeIn(world, camp, target.kind, free)
    blast(world, camp, tile, 1, 'illusion')
    return true
  }
  if (effect.kind === 'illusion-squad') {
    for (const free of freeTiles(world, tile, effect.count, false)) fadeIn(world, camp, effect.unit, free)
    blast(world, camp, tile, 2, 'illusion')
    return true
  }
  if (effect.kind === 'spawn-units') {
    if (!isInInfluence(world, camp, tile)) return reject(world, 'out-of-influence')
    const room = populationCapOf(world, camp) - populationOf(world, camp)
    const count = Math.min(effect.count, Math.floor(room / UNITS[effect.unit].population))
    if (count <= 0) return reject(world, 'population-cap')
    for (const free of freeTiles(world, tile, count, UNITS[effect.unit].layer === 'air')) spawnUnit(world, camp, effect.unit, free)
    blast(world, camp, tile, 1, 'spawn')
    return true
  }
  return reject(world, 'invalid')
}

export const applyAbility = (world: World, campId: number, order: AbilityOrder) => {
  const camp = world.camps[campId]!
  const def = ABILITIES[order.ability]
  if (!def?.effect || def.faction !== camp.factionId) return reject(world, 'invalid')
  if (def.tier > camp.tier) return reject(world, 'tier-locked')
  const slot = activeAbilitiesOf(camp.factionId).indexOf(def.id)
  if (camp.abilityReadyAt[slot]! > world.tick) return reject(world, 'on-cooldown')
  if (camp.crystal < def.crystal) return reject(world, 'insufficient-resources')

  let tile: Axial
  let target: UnitState | undefined
  if (def.target === 'unit') {
    target = findUnit(world, order.unitId ?? -1)
    if (!target || target.camp !== campId || isIllusion(target) || UNITS[target.kind].attack === null) return reject(world, 'invalid')
    tile = target.tile
  } else {
    if (!isTile(order.tile) || tileIndex(world.map, order.tile) < 0 || !isVisibleTo(world, campId, order.tile))
      return reject(world, 'invalid')
    tile = order.tile
  }
  if (runEffect(world, campId, def.effect, tile, target) !== true) return
  camp.crystal -= def.crystal
  camp.abilityReadyAt[slot] = world.tick + def.cooldownTicks
}

export const applyBurrow = (world: World, order: Extract<Order, { kind: 'burrow' }>) => {
  const units = [...new Set(order.unitIds)]
    .sort((a, b) => a - b)
    .map((id) => findUnit(world, id))
    .filter((unit): unit is UnitState => unit !== undefined && UNITS[unit.kind].burrow !== null)
  if (units.length === 0) return reject(world, 'invalid')
  let blocked = false
  for (const unit of units) {
    if (!setBurrowed(world, unit, order.burrowed === true)) blocked = true
  }
  if (blocked) reject(world, 'tile-occupied')
}

// Illusions fade after their time, or the moment a detector gets close; the first hit already kills them.
export const updateIllusions = (world: World) => {
  for (const unit of world.units.filter(isIllusion)) {
    if (world.tick >= unit.illusionUntil || isUnmaskedBy(world, unit)) removeUnit(world, unit)
  }
}

export const applyRegeneration = (world: World) => {
  for (const unit of world.units) {
    const { regenEveryTicks, regenAmount = 1 } = passivesOf(world.camps[unit.camp]!.factionId)
    if (!regenEveryTicks || isIllusion(unit) || (world.tick + unit.id) % regenEveryTicks !== 0) continue
    unit.hp = Math.min(UNITS[unit.kind].hp, unit.hp + regenAmount)
  }
}
