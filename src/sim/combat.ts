import { BUILDINGS } from '../content/buildings'
import { COMBAT_RULES, DAMAGE_MULTIPLIERS, type DamageType, type Layer } from '../content/combat'
import { passivesOf } from '../content/factions'
import { TERRAINS } from '../content/terrains'
import { type AttackDef, UNITS } from '../content/units'
import { type Axial, hexDistance, hexLine } from '../shared/hex'
import { tileIndex } from '../shared/hexMap'
import { setBurrowed } from './burrow'
import { isDetectedBy } from './detection'
import { assignGoal, stopMoving } from './movement'
import { isVisibleTo } from './vision'
import { type BuildingState, findTarget, isIllusion, reservationsFor, type TargetRef, type UnitState, type World } from './world'

export type Entity = UnitState | BuildingState

const NOT_HIT_YET = -1000
const LEASH_BONUS = 2

export const isUnit = (entity: Entity): entity is UnitState => 'task' in entity

export const layerOf = (entity: Entity): Layer => {
  if (!isUnit(entity)) return 'ground'
  return entity.burrowed ? 'underground' : UNITS[entity.kind].layer
}

// A buried unit can only be hit by a Camp that detects it, and only by weapons that reach the ground.
export const isHittable = (world: World, camp: number, layers: readonly Layer[], entity: Entity) => {
  if (isUnit(entity) && entity.burrowed) return layers.includes('ground') && isDetectedBy(world, entity, camp)
  return layers.includes(layerOf(entity))
}

export const attackRange = (world: World, unit: UnitState, attack: AttackDef) =>
  attack.range + (attack.indirect ? (passivesOf(world.camps[unit.camp]!.factionId).indirectRangeBonus ?? 0) : 0)

const attackPower = (world: World, unit: UnitState, attack: AttackDef) => {
  if (isIllusion(unit)) return 0
  if (world.tick > unit.ambushUntil) return attack.damage
  const bonus = (UNITS[unit.kind].burrow?.ambushBonusPercent ?? 0) + (passivesOf(world.camps[unit.camp]!.factionId).ambushBonusPercent ?? 0)
  return Math.floor((attack.damage * (100 + bonus)) / 100)
}

const defOf = (entity: Entity) => (isUnit(entity) ? UNITS[entity.kind] : BUILDINGS[entity.kind])

export const initialCombatState = { lastHitTick: NOT_HIT_YET, lastHitBy: -1 }

const isEnemy = (world: World, camp: number, entity: Entity) => entity.camp !== camp && !world.camps[entity.camp]!.eliminated

const blocksSight = (world: World, tile: Axial) => {
  const index = tileIndex(world.map, tile)
  return index >= 0 && TERRAINS[world.map.terrains[index]!]!.blocksSight
}

// Direct fire is stopped by a ridge between the two Cases unless one end stands on high ground; air shots pass over.
export const hasLineOfSight = (world: World, from: Axial, to: Axial, fromLayer: Layer, toLayer: Layer) => {
  if (fromLayer === 'air' || toLayer === 'air') return true
  if (blocksSight(world, from) || blocksSight(world, to)) return true
  return hexLine(from, to)
    .slice(1, -1)
    .every((tile) => !blocksSight(world, tile))
}

const absorb = (holder: { shield: number }, base: number, type: DamageType) => {
  const effective = Math.max(1, Math.floor((base * DAMAGE_MULTIPLIERS[type].shield) / 100))
  if (holder.shield >= effective) {
    holder.shield -= effective
    return 0
  }
  const leftover = Math.floor((base * (effective - holder.shield)) / effective)
  holder.shield = 0
  return leftover
}

const zoneShieldFor = (world: World, victim: Entity) =>
  world.buildings.find((building) => {
    const zone = BUILDINGS[building.kind].zoneShield
    return (
      zone !== null &&
      building !== victim &&
      building.camp === victim.camp &&
      building.complete &&
      building.shield > 0 &&
      hexDistance(building.tile, victim.tile) <= zone.radius
    )
  })

export const dealDamage = (world: World, victim: Entity, base: number, type: DamageType, attackerCamp: number) => {
  if (base <= 0) return
  victim.lastHitBy = attackerCamp
  victim.lastHitTick = world.tick
  let remaining = base
  const zone = zoneShieldFor(world, victim)
  if (zone) {
    remaining = absorb(zone, remaining, type)
    zone.lastHitTick = world.tick
  }
  if (remaining > 0 && victim.shield > 0) remaining = absorb(victim, remaining, type)
  if (remaining <= 0) return
  const def = defOf(victim)
  const afterArmor = Math.max(1, Math.floor((remaining * DAMAGE_MULTIPLIERS[type][def.armorClass]) / 100) - def.armor)
  const cover = layerOf(victim) === 'air' ? 0 : TERRAINS[world.map.terrains[tileIndex(world.map, victim.tile)]!]!.defenseBonus
  const dealt = Math.floor((afterArmor * (100 - Math.round(cover * 100))) / 100)
  victim.hp -= Math.max(COMBAT_RULES.minDamage, dealt)
}

const resolveTarget = (world: World, unit: UnitState, attack: AttackDef, ref: TargetRef) => {
  const entity = findTarget(world, ref)
  if (!entity || !isEnemy(world, unit.camp, entity) || !isHittable(world, unit.camp, attack.targets, entity)) return undefined
  return isVisibleTo(world, unit.camp, entity.tile) ? entity : undefined
}

const acquire = (world: World, unit: UnitState, attack: AttackDef, maxRange: number) => {
  let best: { ref: TargetRef; entity: Entity } | null = null
  let bestScore = Number.POSITIVE_INFINITY
  const consider = (kind: TargetRef['kind'], entity: Entity) => {
    if (!isEnemy(world, unit.camp, entity) || !isHittable(world, unit.camp, attack.targets, entity)) return
    const distance = hexDistance(unit.tile, entity.tile)
    if (distance > maxRange || distance < attack.minRange || !isVisibleTo(world, unit.camp, entity.tile)) return
    const score = distance * 2 + (kind === 'building' ? 1 : 0)
    if (score < bestScore) {
      bestScore = score
      best = { ref: { kind, id: entity.id }, entity }
    }
  }
  for (const other of world.units) consider('unit', other)
  for (const building of world.buildings) consider('building', building)
  return best as { ref: TargetRef; entity: Entity } | null
}

const isIdle = (unit: UnitState) => unit.order.kind === 'none' && unit.task.kind === 'idle' && unit.goal === null && unit.path.length === 0

const fire = (world: World, unit: UnitState, attack: AttackDef, target: Entity) => {
  unit.cooldown = attack.cooldown
  world.shots.push({ shooter: unit.id, camp: unit.camp, from: unit.tile, to: target.tile, indirect: attack.indirect })
  const power = attackPower(world, unit, attack)
  unit.ambushUntil = 0
  if (attack.splash === 0) return dealDamage(world, target, power, attack.type, unit.camp)
  const splash = (entity: Entity) => {
    const distance = hexDistance(entity.tile, target.tile)
    if (distance > attack.splash || !isEnemy(world, unit.camp, entity) || !isHittable(world, unit.camp, attack.targets, entity)) return
    const damage = distance === 0 ? power : Math.floor((power * COMBAT_RULES.splashFalloffPercent) / 100)
    dealDamage(world, entity, damage, attack.type, unit.camp)
  }
  for (const other of world.units) splash(other)
  for (const building of world.buildings) splash(building)
}

const resumeMarch = (world: World, unit: UnitState) => {
  const { order } = unit
  if (order.kind !== 'amove' || unit.goal !== null || unit.next !== null) return
  if (unit.tile.q === order.goal.q && unit.tile.r === order.goal.r) {
    unit.order = { kind: 'none' }
    return
  }
  assignGoal(world, unit, order.goal)
  if (unit.path.length === 0) unit.order = { kind: 'none' }
}

const engage = (world: World, unit: UnitState, attack: AttackDef, target: Entity) => {
  const distance = hexDistance(unit.tile, target.tile)
  const range = attackRange(world, unit, attack)
  const reachable =
    distance >= attack.minRange &&
    distance <= range &&
    (attack.indirect || hasLineOfSight(world, unit.tile, target.tile, layerOf(unit), layerOf(target)))
  if (reachable) {
    if (unit.goal !== null) stopMoving(unit)
    if (unit.next !== null || unit.cooldown > 0) return
    fire(world, unit, attack, target)
    return
  }
  if (distance < attack.minRange) return
  const explicit = unit.order.kind !== 'none'
  const mayChase = explicit || unit.stance === 'aggressive'
  const leash = range + COMBAT_RULES.acquireBonusRange + LEASH_BONUS
  if (!mayChase || (!explicit && distance > leash)) {
    unit.target = null
    return
  }
  if (unit.goal === null || hexDistance(unit.goal, target.tile) > 1) assignGoal(world, unit, target.tile)
}

// A buried unit comes up by itself when a visible enemy gets within its ambush range.
const surfaceOnAmbush = (world: World, unit: UnitState, attack: AttackDef) => {
  const burrow = UNITS[unit.kind].burrow
  if (!burrow || !acquire(world, unit, attack, burrow.ambushRange)) return false
  return setBurrowed(world, unit, false)
}

export const stepUnitCombat = (world: World, unit: UnitState) => {
  const attack = UNITS[unit.kind].attack
  if (!attack) return
  if (unit.cooldown > 0) unit.cooldown -= 1
  if (unit.burrowed && !surfaceOnAmbush(world, unit, attack)) return
  let target = unit.target ? resolveTarget(world, unit, attack, unit.target) : undefined
  if (unit.target && !target) {
    unit.target = null
    if (unit.order.kind === 'attack') unit.order = { kind: 'none' }
  }
  if (!target && world.tick % COMBAT_RULES.acquireEveryTicks === unit.id % COMBAT_RULES.acquireEveryTicks) {
    const marching = unit.order.kind === 'amove'
    if (marching || isIdle(unit)) {
      const range = attackRange(world, unit, attack)
      const reach = marching || unit.stance === 'aggressive' ? range + COMBAT_RULES.acquireBonusRange : range
      const found = acquire(world, unit, attack, reach)
      if (found) {
        unit.target = found.ref
        target = found.entity
      }
    }
  }
  if (!target) return resumeMarch(world, unit)
  engage(world, unit, attack, target)
}

export const regenerateShields = (world: World) => {
  const regen = (entity: Entity) => {
    const def = defOf(entity)
    if (entity.shield >= def.shield || world.tick - entity.lastHitTick < COMBAT_RULES.shieldRegenDelayTicks) return
    entity.shield = Math.min(def.shield, entity.shield + def.shieldRegen)
  }
  for (const unit of world.units) regen(unit)
  for (const building of world.buildings) regen(building)
}

const releaseUnit = (world: World, unit: UnitState) => {
  const reserved = reservationsFor(world, unit)
  for (const tile of [unit.tile, unit.next]) {
    if (!tile) continue
    const index = tileIndex(world.map, tile)
    if (reserved.get(index) === unit.id) reserved.delete(index)
  }
}

export const removeUnit = (world: World, unit: UnitState) => {
  releaseUnit(world, unit)
  world.units = world.units.filter((candidate) => candidate !== unit)
}

export const removeBuilding = (world: World, building: BuildingState) => {
  world.obstacles.delete(tileIndex(world.map, building.tile))
  world.buildings = world.buildings.filter((candidate) => candidate !== building)
}

const credit = (world: World, entity: Entity) => {
  const killer = world.camps[entity.lastHitBy]
  if (killer && killer.id !== entity.camp && isUnit(entity) && !isIllusion(entity)) killer.kills += 1
}

export const removeDestroyed = (world: World) => {
  for (const unit of world.units.filter((candidate) => candidate.hp <= 0)) {
    credit(world, unit)
    removeUnit(world, unit)
  }
  for (const building of world.buildings.filter((candidate) => candidate.hp <= 0)) removeBuilding(world, building)
}
