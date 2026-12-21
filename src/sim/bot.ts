import { ABILITIES, type AbilityDef } from '../content/abilities'
import { ARMY_SCRIPTS, BOT_PROFILES, type BotProfile } from '../content/botProfiles'
import { BUILDINGS, type BuildingId, specialProductionOf } from '../content/buildings'
import type { FactionId } from '../content/factions'
import type { BotDifficulty } from '../content/netRules'
import { RULES } from '../content/rules'
import { MAX_TIER, RESEARCH } from '../content/tech'
import { UNITS, type UnitId } from '../content/units'
import { type Axial, hexDistance, hexLine, hexRing } from '../shared/hex'
import type { Order } from '../shared/orders'
import type { BotState, BotView } from './botView'

const DEFEND_RADIUS = 10
const BUILD_RING_MIN = 2
const BUILD_RING_MAX = 6
const REGROUP_BELOW = 3
const CRYSTAL_WORKER_MODULO = 3
const HOUSING_MARGIN = 6
const MICRO_REACH_BONUS = 1
const CLEARED_SLOT_RADIUS = 3
const OWN_BASE_RADIUS = 6
const RALLY_DISTANCE = 6
const ACTION_COST = 600
const ACTION_BURST = 4

export const initialBotState = (difficulty: BotDifficulty): BotState => ({
  difficulty,
  scriptIndex: 0,
  attacking: false,
  enemyBuildings: [],
  abilityHoldUntil: 0,
  actionCredit: ACTION_BURST * ACTION_COST,
})

interface Budget {
  ore: number
  crystal: number
  population: number
  actions: number
}

const spend = (budget: Budget, cost: { ore: number; crystal: number }, population = 0) => {
  budget.ore -= cost.ore
  budget.crystal -= cost.crystal
  budget.population += population
}

const canAfford = (budget: Budget, cost: { ore: number; crystal: number }) => budget.ore >= cost.ore && budget.crystal >= cost.crystal

const nearest = <T extends { tile: Axial; id: number }>(from: Axial, candidates: readonly T[]) =>
  candidates.reduce<T | undefined>((best, candidate) => {
    if (!best) return candidate
    const delta = hexDistance(from, candidate.tile) - hexDistance(from, best.tile)
    return delta < 0 || (delta === 0 && candidate.id < best.id) ? candidate : best
  }, undefined)

const rememberEnemies = (state: BotState, view: BotView) => {
  const seen = new Set(view.enemyBuildings.map((building) => building.id))
  const kept = state.enemyBuildings.filter((memory) => seen.has(memory.id) || !view.isVisible(memory.tile))
  for (const building of view.enemyBuildings) {
    if (!kept.some((memory) => memory.id === building.id)) kept.push({ id: building.id, tile: building.tile })
  }
  state.enemyBuildings = kept
}

const issue = (budget: Budget, orders: Order[], order: Order) => {
  budget.actions -= 1
  orders.push(order)
}

const planGathering = (view: BotView, budget: Budget, orders: Order[]) => {
  const ore = view.deposits.filter((deposit) => deposit.resource === 'ore')
  const crystal = view.deposits.filter((deposit) => deposit.resource === 'crystal')
  const idle = view.units.filter((unit) => unit.kind === 'worker' && unit.activity === 'idle')
  const assignments = new Map<number, number[]>()
  for (const worker of idle) {
    const wantsCrystal = crystal.length > 0 && worker.id % CRYSTAL_WORKER_MODULO === 0
    const deposit = nearest(worker.tile, wantsCrystal ? crystal : ore.length > 0 ? ore : crystal)
    if (deposit) assignments.set(deposit.id, [...(assignments.get(deposit.id) ?? []), worker.id])
  }
  // Like a human box-selecting them, workers heading to the same deposit cost a single Order.
  for (const [depositId, unitIds] of assignments) {
    if (budget.actions < 1) return
    issue(budget, orders, { kind: 'collect', unitIds, depositId })
  }
}

const findBuildSite = (view: BotView, kind: BuildingId, home: Axial) => {
  for (let radius = BUILD_RING_MIN; radius <= BUILD_RING_MAX; radius++) {
    for (const tile of hexRing(home, radius)) {
      if (view.deposits.some((deposit) => hexDistance(deposit.tile, tile) <= 1)) continue
      if (view.canPlace(kind, tile)) return tile
    }
  }
  return undefined
}

const planConstruction = (view: BotView, profile: BotProfile, budget: Budget, home: Axial, orders: Order[]) => {
  const count = (kind: BuildingId) => view.buildings.filter((building) => building.kind === kind).length
  const unfinished = view.buildings.some((building) => !building.complete)
  if (unfinished || budget.actions < 1) return
  const builder = view.units.find((unit) => unit.kind === 'worker' && unit.activity !== 'build')
  if (!builder) return
  const wants: BuildingId[] = []
  if (budget.population + HOUSING_MARGIN > view.populationCap) wants.push('generator')
  const special = specialProductionOf(view.factionId)
  if (count('barracks') < 1) wants.push('barracks')
  if (special && count(special.id) < (profile.barracksTarget >= 3 ? 2 : 1)) wants.push(special.id)
  if (count('barracks') < profile.barracksTarget) wants.push('barracks')
  if (BUILDINGS.shieldGenerator.faction === view.factionId && count('shieldGenerator') < 1 && count('barracks') > 0) {
    wants.push('shieldGenerator')
  }
  if (count('refinery') < profile.expansionSpeed - 1) wants.push('refinery')
  const kind = wants.find((candidate) => canAfford(budget, BUILDINGS[candidate]))
  if (!kind) return
  const tile = findBuildSite(view, kind, home)
  if (!tile) return
  spend(budget, BUILDINGS[kind])
  issue(budget, orders, { kind: 'build', unitId: builder.id, building: kind, tile })
}

const planResearch = (view: BotView, profile: BotProfile, budget: Budget, armySize: number, orders: Order[]) => {
  const target = view.tier + 1
  if (view.researching || target > MAX_TIER || !view.buildings.some((building) => building.kind === 'barracks' && building.complete)) return
  if (target === MAX_TIER && (!profile.researchTier3 || armySize < REGROUP_BELOW * 2)) return
  const cost = RESEARCH[target as 2 | 3]
  if (budget.actions < 1 || !canAfford(budget, cost)) return
  spend(budget, cost)
  issue(budget, orders, { kind: 'research' })
}

const isProducible = (view: BotView, unit: UnitId, budget: Budget) => {
  const def = UNITS[unit]
  if (def.tier > view.tier || (def.faction !== null && def.faction !== view.factionId)) return false
  if (def.elite && view.eliteCount >= RULES.eliteCap) return false
  return budget.population + def.population <= view.populationCap
}

// Towards the middle of the public map layout, so new units leave the production site instead of crowding it.
const rallyPoint = (view: BotView) => {
  const hq = view.buildings.find((building) => building.kind === 'hq')
  if (!hq || view.startSlots.length === 0) return undefined
  const sum = view.startSlots.reduce((acc, slot) => ({ q: acc.q + slot.q, r: acc.r + slot.r }), { q: 0, r: 0 })
  const middle = { q: Math.round(sum.q / view.startSlots.length), r: Math.round(sum.r / view.startSlots.length) }
  const line = hexLine(hq.tile, middle)
  for (let i = Math.min(RALLY_DISTANCE, line.length - 1); i > 0; i--) if (view.isPassable(line[i]!)) return line[i]
  return undefined
}

const scriptOf = (view: BotView) => ARMY_SCRIPTS[view.factionId as FactionId] ?? ARMY_SCRIPTS.aerians

const planProduction = (view: BotView, profile: BotProfile, state: BotState, budget: Budget, orders: Order[]) => {
  const hq = view.buildings.find((building) => building.kind === 'hq')
  const workers = view.units.filter((unit) => unit.kind === 'worker').length
  if (
    budget.actions >= 1 &&
    hq &&
    hq.queueLength < 2 &&
    workers + hq.queueLength < profile.workerTarget &&
    isProducible(view, 'worker', budget)
  ) {
    if (canAfford(budget, UNITS.worker)) {
      spend(budget, UNITS.worker, 1)
      issue(budget, orders, { kind: 'produce', buildingId: hq.id, unit: 'worker' })
    }
  }
  const { units: script } = scriptOf(view)
  const producers = view.buildings.filter(
    (building) => building.complete && BUILDINGS[building.kind].produces.length > 0 && building.kind !== 'hq',
  )
  for (const producer of producers) {
    if (budget.actions >= 1 && !producer.rally) {
      const rally = rallyPoint(view)
      if (rally) issue(budget, orders, { kind: 'rally', buildingId: producer.id, tile: rally })
    }
    if (budget.actions < 1) return
    if (producer.queueLength >= 2) continue
    const trains = (unit: UnitId) => BUILDINGS[producer.kind].produces.includes(unit) && isProducible(view, unit, budget)
    const offset = script.findIndex((_, i) => trains(script[(state.scriptIndex + i) % script.length]!))
    if (offset < 0) continue
    const index = (state.scriptIndex + offset) % script.length
    const unit = script[index]!
    if (!canAfford(budget, UNITS[unit])) return
    spend(budget, UNITS[unit], UNITS[unit].population)
    state.scriptIndex = index + 1
    issue(budget, orders, { kind: 'produce', buildingId: producer.id, unit })
  }
}

const pickAttackTarget = (state: BotState, view: BotView, home: Axial): Axial | undefined => {
  const remembered = nearest(home, state.enemyBuildings)
  if (remembered) return remembered.tile
  const unexplored = view.startSlots.filter((slot) => {
    if (hexDistance(slot, home) <= OWN_BASE_RADIUS) return false
    const cleared = view.isVisible(slot) && !view.enemyBuildings.some((building) => hexDistance(building.tile, slot) <= CLEARED_SLOT_RADIUS)
    return !cleared
  })
  return nearest(
    home,
    unexplored.map((tile, id) => ({ tile, id })),
  )?.tile
}

const hashRoll = (tick: number, camp: number) => ((Math.imul(tick + 1, 2654435761) + Math.imul(camp + 1, 40503)) >>> 0) % 100

const planMicro = (view: BotView, profile: BotProfile, budget: Budget, orders: Order[]) => {
  if (budget.actions < 1 || profile.microPrecision === 0 || hashRoll(view.tick, view.camp) >= profile.microPrecision) return
  const fighters = view.units.filter((unit) => isFighter(unit) && unit.engaged)
  if (fighters.length === 0) return
  const reachable = view.enemyUnits.filter((enemy) =>
    fighters.some((unit) => hexDistance(unit.tile, enemy.tile) <= UNITS[unit.kind].attack!.range + MICRO_REACH_BONUS),
  )
  const weakest = reachable.reduce<(typeof reachable)[number] | undefined>(
    (best, enemy) => (!best || enemy.hp < best.hp || (enemy.hp === best.hp && enemy.id < best.id) ? enemy : best),
    undefined,
  )
  if (!weakest) return
  const shooters = fighters.filter((unit) => {
    const attack = UNITS[unit.kind].attack!
    const layer = UNITS[weakest.kind].layer
    return attack.targets.includes(layer) && hexDistance(unit.tile, weakest.tile) <= attack.range + MICRO_REACH_BONUS
  })
  if (shooters.length > 0)
    issue(budget, orders, { kind: 'attack', unitIds: shooters.map((unit) => unit.id), targetKind: 'unit', targetId: weakest.id })
}

const isFighter = (unit: BotView['units'][number]) => UNITS[unit.kind].attack !== null

const planBurrow = (view: BotView, budget: Budget, orders: Order[]) => {
  if (budget.actions < 1) return
  const idle = view.units.filter(
    (unit) => UNITS[unit.kind].burrow !== null && !unit.burrowed && !unit.engaged && unit.activity === 'idle' && unit.combat === 'none',
  )
  if (idle.length > 0) issue(budget, orders, { kind: 'burrow', unitIds: idle.map((unit) => unit.id), burrowed: true })
}

const countWithin = (center: Axial, radius: number, tiles: readonly Axial[]) =>
  tiles.filter((tile) => hexDistance(tile, center) <= radius).length

// The Case, among those given, that catches the most of `tiles`; the first one wins a tie.
const bestCluster = (candidates: readonly Axial[], radius: number, tiles: readonly Axial[]) =>
  candidates.reduce<{ tile: Axial; count: number } | undefined>((best, tile) => {
    const count = countWithin(tile, radius, tiles)
    return !best || count > best.count ? { tile, count } : best
  }, undefined)

const chooseAbilityOrder = (view: BotView, profile: BotProfile, def: AbilityDef): Order | undefined => {
  const effect = def.effect
  if (!effect) return undefined
  const fighters = view.units.filter((unit) => isFighter(unit) && !unit.illusion)
  const engaged = fighters.filter((unit) => unit.engaged)
  const need = profile.abilityMinTargets
  if (effect.kind === 'area-damage') {
    const hittable = view.enemyUnits.filter((enemy) => effect.layers.includes(UNITS[enemy.kind].layer))
    const best = bestCluster(
      hittable.map((enemy) => enemy.tile),
      effect.radius,
      hittable.map((enemy) => enemy.tile),
    )
    return best && best.count >= need ? { kind: 'ability', ability: def.id, tile: best.tile } : undefined
  }
  if (effect.kind === 'spawn-units') {
    const hq = view.buildings.find((building) => building.kind === 'hq')
    const room = view.populationCap - view.population
    if (!hq || engaged.length === 0 || room < effect.count * UNITS[effect.unit].population) return undefined
    return { kind: 'ability', ability: def.id, tile: hq.tile }
  }
  if (engaged.length < need) return undefined
  if (effect.kind === 'illusion-copies') {
    const strongest = engaged.reduce((best, unit) => (unit.hp > best.hp ? unit : best))
    return { kind: 'ability', ability: def.id, unitId: strongest.id }
  }
  const tiles = engaged.map((unit) => unit.tile)
  if (effect.kind === 'illusion-squad') return { kind: 'ability', ability: def.id, tile: tiles[0]! }
  const radius = effect.radius
  const best = bestCluster(tiles, radius, tiles)
  if (!best || best.count < Math.min(need, 2)) return undefined
  if (effect.kind === 'area-heal') {
    const hurt = engaged.filter((unit) => unit.hp < UNITS[unit.kind].hp * 0.7 && hexDistance(unit.tile, best.tile) <= radius)
    if (hurt.length < 2) return undefined
  }
  return { kind: 'ability', ability: def.id, tile: best.tile }
}

const planAbilities = (view: BotView, profile: BotProfile, state: BotState, budget: Budget, orders: Order[]) => {
  if (budget.actions < 1 || view.tick < state.abilityHoldUntil) return
  for (const { id, ready } of view.abilities) {
    const def = ABILITIES[id]
    if (!ready || budget.crystal < def.crystal) continue
    const order = chooseAbilityOrder(view, profile, def)
    if (!order) continue
    budget.crystal -= def.crystal
    state.abilityHoldUntil = view.tick + profile.abilityPatience
    issue(budget, orders, order)
    return
  }
}

const planArmy = (view: BotView, profile: BotProfile, state: BotState, budget: Budget, home: Axial, orders: Order[]) => {
  const army = view.units.filter((unit) => isFighter(unit))
  const fielded = army.filter((unit) => !unit.illusion).length
  const attackSize = Math.ceil((profile.attackArmySize * scriptOf(view).attackSizePercent) / 100)
  const threats = view.enemyUnits.filter((enemy) => hexDistance(enemy.tile, home) <= DEFEND_RADIUS)
  const threat = nearest(home, threats)
  if (threat) {
    state.attacking = false
    const unitIds = army.filter((unit) => unit.combat !== 'amove').map((unit) => unit.id)
    if (budget.actions >= 1 && unitIds.length > 0) issue(budget, orders, { kind: 'amove', unitIds, target: threat.tile })
    return
  }
  if (!state.attacking && fielded >= attackSize) state.attacking = true
  if (state.attacking && fielded < REGROUP_BELOW) state.attacking = false
  if (!state.attacking || budget.actions < 1) return
  const target = pickAttackTarget(state, view, home)
  if (!target) return
  const unitIds = army.filter((unit) => unit.activity === 'idle' && unit.combat === 'none').map((unit) => unit.id)
  if (unitIds.length > 0) issue(budget, orders, { kind: 'amove', unitIds, target })
}

// Reads only what the Bot's view exposes, so it cannot see through the Brouillard de guerre.
export const thinkBot = (state: BotState, view: BotView): Order[] => {
  const profile = BOT_PROFILES[state.difficulty]
  const hq = view.buildings.find((building) => building.kind === 'hq')
  if (!hq) return []
  const orders: Order[] = []
  state.actionCredit = Math.min(state.actionCredit + profile.actionsPerMinute * profile.thinkInterval, ACTION_BURST * ACTION_COST)
  const actions = Math.floor(state.actionCredit / ACTION_COST)
  const budget: Budget = { ore: view.ore, crystal: view.crystal, population: view.population, actions }
  rememberEnemies(state, view)
  // Most urgent first: whatever the action budget cannot cover waits for a later think.
  planArmy(view, profile, state, budget, hq.tile, orders)
  planAbilities(view, profile, state, budget, orders)
  // Before construction: a later collect Order would pull the builder off its site.
  planGathering(view, budget, orders)
  planConstruction(view, profile, budget, hq.tile, orders)
  planProduction(view, profile, state, budget, orders)
  planResearch(view, profile, budget, view.units.filter(isFighter).length, orders)
  planBurrow(view, budget, orders)
  planMicro(view, profile, budget, orders)
  state.actionCredit -= (actions - budget.actions) * ACTION_COST
  return orders
}
