import type { DamageType, Layer } from './combat'
import type { UnitId } from './units'

export type FactionKey = 'aerians' | 'artillerists' | 'guardians' | 'illusionists' | 'burrowers' | 'swarm'

export type AbilityId =
  | 'zone-shield'
  | 'shield-surge'
  | 'bulwark'
  | 'high-altitude'
  | 'air-strike'
  | 'tailwind'
  | 'long-barrel'
  | 'barrage'
  | 'orbital-strike'
  | 'mirage'
  | 'mirror-image'
  | 'phantom-legion'
  | 'ambush'
  | 'tremor'
  | 'earthquake'
  | 'regeneration'
  | 'brood'
  | 'molt'

export type AbilityEffect =
  | { kind: 'area-damage'; radius: number; damage: number; type: DamageType; layers: readonly Layer[] }
  | { kind: 'area-shield'; radius: number; amount: number }
  | { kind: 'area-heal'; radius: number; amount: number }
  | { kind: 'area-haste'; radius: number; ticks: number }
  // Targets an own fighting unit and drops Illusions of its kind around it.
  | { kind: 'illusion-copies'; count: number }
  | { kind: 'illusion-squad'; unit: UnitId; count: number }
  | { kind: 'spawn-units'; unit: UnitId; count: number }

// Always-on bonuses of a Faction; the rules read them, nothing else is special-cased.
export interface PassiveModifiers {
  airSpeedPercent?: number
  indirectRangeBonus?: number
  illusionDurationPercent?: number
  ambushBonusPercent?: number
  regenEveryTicks?: number
  regenAmount?: number
}

export interface AbilityDef {
  id: AbilityId
  faction: FactionKey
  // Palier needed; passive abilities are all tier 1.
  tier: 1 | 2 | 3
  crystal: number
  cooldownTicks: number
  // Null for a passive ability.
  target: 'tile' | 'unit' | null
  effect: AbilityEffect | null
  passive: PassiveModifiers | null
}

const passive = (id: AbilityId, faction: FactionKey, modifiers: PassiveModifiers | null): AbilityDef => ({
  id,
  faction,
  tier: 1,
  crystal: 0,
  cooldownTicks: 0,
  target: null,
  effect: null,
  passive: modifiers,
})

const active = (
  id: AbilityId,
  faction: FactionKey,
  tier: 2 | 3,
  crystal: number,
  cooldownTicks: number,
  target: 'tile' | 'unit',
  effect: AbilityEffect,
): AbilityDef => ({ id, faction, tier, crystal, cooldownTicks, target, effect, passive: null })

const AIR_AND_GROUND: readonly Layer[] = ['ground', 'air']
const GROUND: readonly Layer[] = ['ground']

export const ABILITIES: Record<AbilityId, AbilityDef> = {
  'zone-shield': passive('zone-shield', 'guardians', null),
  'shield-surge': active('shield-surge', 'guardians', 2, 40, 350, 'tile', { kind: 'area-shield', radius: 3, amount: 100 }),
  bulwark: active('bulwark', 'guardians', 3, 80, 600, 'tile', { kind: 'area-shield', radius: 4, amount: 300 }),

  'high-altitude': passive('high-altitude', 'aerians', { airSpeedPercent: 33 }),
  'air-strike': active('air-strike', 'aerians', 2, 40, 300, 'tile', {
    kind: 'area-damage',
    radius: 1,
    damage: 70,
    type: 'energy',
    layers: AIR_AND_GROUND,
  }),
  tailwind: active('tailwind', 'aerians', 3, 60, 450, 'tile', { kind: 'area-haste', radius: 3, ticks: 100 }),

  'long-barrel': passive('long-barrel', 'artillerists', { indirectRangeBonus: 1 }),
  barrage: active('barrage', 'artillerists', 2, 50, 350, 'tile', {
    kind: 'area-damage',
    radius: 2,
    damage: 60,
    type: 'explosive',
    layers: GROUND,
  }),
  'orbital-strike': active('orbital-strike', 'artillerists', 3, 100, 700, 'tile', {
    kind: 'area-damage',
    radius: 2,
    damage: 160,
    type: 'explosive',
    layers: GROUND,
  }),

  mirage: passive('mirage', 'illusionists', { illusionDurationPercent: 50 }),
  'mirror-image': active('mirror-image', 'illusionists', 2, 30, 250, 'unit', { kind: 'illusion-copies', count: 2 }),
  'phantom-legion': active('phantom-legion', 'illusionists', 3, 70, 500, 'tile', { kind: 'illusion-squad', unit: 'shooter', count: 5 }),

  ambush: passive('ambush', 'burrowers', { ambushBonusPercent: 50 }),
  tremor: active('tremor', 'burrowers', 2, 40, 300, 'tile', {
    kind: 'area-damage',
    radius: 2,
    damage: 45,
    type: 'kinetic',
    layers: GROUND,
  }),
  earthquake: active('earthquake', 'burrowers', 3, 90, 600, 'tile', {
    kind: 'area-damage',
    radius: 3,
    damage: 90,
    type: 'kinetic',
    layers: GROUND,
  }),

  regeneration: passive('regeneration', 'swarm', { regenEveryTicks: 10, regenAmount: 1 }),
  brood: active('brood', 'swarm', 2, 30, 300, 'tile', { kind: 'spawn-units', unit: 'swarmling', count: 4 }),
  molt: active('molt', 'swarm', 3, 60, 450, 'tile', { kind: 'area-heal', radius: 3, amount: 80 }),
}

export const isActive = (id: AbilityId) => ABILITIES[id].target !== null
