import type { ArmorClass, DamageType, Layer } from './combat'
import type { FactionId } from './factions'

export type UnitId = 'worker' | 'infantry' | 'shooter' | 'mortar' | 'drone' | 'titan' | 'warden'

export interface AttackDef {
  damage: number
  type: DamageType
  range: number
  minRange: number
  cooldown: number
  // Radius in Cases of the area damage around the target; 0 hits the target alone.
  splash: number
  // Tir indirect: needs no line of sight.
  indirect: boolean
  targets: readonly Layer[]
}

export interface UnitDef {
  id: UnitId
  ore: number
  crystal: number
  produceTicks: number
  population: number
  hp: number
  armor: number
  armorClass: ArmorClass
  shield: number
  shieldRegen: number
  layer: Layer
  vision: number
  tier: 1 | 2 | 3
  elite: boolean
  faction: FactionId | null
  attack: AttackDef | null
  moveTicksPerCost: number
  carryCapacity: number
  builder: boolean
}

const BOTH: readonly Layer[] = ['ground', 'air']
const GROUND: readonly Layer[] = ['ground']

const base = {
  crystal: 0,
  armor: 0,
  armorClass: 'light',
  shield: 0,
  shieldRegen: 0,
  layer: 'ground',
  tier: 1,
  elite: false,
  faction: null,
  attack: null,
  carryCapacity: 0,
  builder: false,
  population: 1,
  moveTicksPerCost: 4,
} as const satisfies Partial<UnitDef>

export const UNITS: Record<UnitId, UnitDef> = {
  worker: { ...base, id: 'worker', ore: 50, produceTicks: 60, hp: 40, vision: 4, carryCapacity: 10, builder: true },
  infantry: {
    ...base,
    id: 'infantry',
    ore: 60,
    produceTicks: 80,
    hp: 80,
    armor: 1,
    vision: 5,
    attack: { damage: 8, type: 'kinetic', range: 1, minRange: 0, cooldown: 8, splash: 0, indirect: false, targets: GROUND },
  },
  shooter: {
    ...base,
    id: 'shooter',
    ore: 80,
    produceTicks: 100,
    hp: 55,
    vision: 6,
    attack: { damage: 6, type: 'kinetic', range: 4, minRange: 0, cooldown: 7, splash: 0, indirect: false, targets: BOTH },
  },
  mortar: {
    ...base,
    id: 'mortar',
    ore: 120,
    produceTicks: 140,
    population: 2,
    hp: 50,
    vision: 5,
    tier: 2,
    moveTicksPerCost: 6,
    attack: { damage: 24, type: 'explosive', range: 8, minRange: 3, cooldown: 25, splash: 1, indirect: true, targets: GROUND },
  },
  drone: {
    ...base,
    id: 'drone',
    ore: 90,
    crystal: 25,
    produceTicks: 100,
    hp: 45,
    vision: 8,
    tier: 2,
    layer: 'air',
    moveTicksPerCost: 2,
    attack: { damage: 5, type: 'energy', range: 3, minRange: 0, cooldown: 6, splash: 0, indirect: false, targets: BOTH },
  },
  titan: {
    ...base,
    id: 'titan',
    ore: 250,
    crystal: 120,
    produceTicks: 250,
    population: 4,
    hp: 400,
    armor: 3,
    armorClass: 'heavy',
    vision: 6,
    tier: 3,
    elite: true,
    moveTicksPerCost: 6,
    attack: { damage: 30, type: 'explosive', range: 5, minRange: 0, cooldown: 15, splash: 0, indirect: false, targets: GROUND },
  },
  warden: {
    ...base,
    id: 'warden',
    ore: 140,
    crystal: 40,
    produceTicks: 150,
    population: 2,
    hp: 120,
    armor: 1,
    armorClass: 'heavy',
    shield: 80,
    shieldRegen: 1,
    vision: 6,
    tier: 2,
    faction: 'guardians',
    attack: { damage: 10, type: 'energy', range: 3, minRange: 0, cooldown: 8, splash: 0, indirect: false, targets: BOTH },
  },
}

export const UNIT_IDS = Object.keys(UNITS) as UnitId[]
