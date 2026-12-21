import type { ArmorClass, DamageType, Layer } from './combat'
import type { FactionId } from './factions'

export type UnitId =
  | 'worker'
  | 'infantry'
  | 'shooter'
  | 'mortar'
  | 'drone'
  | 'titan'
  | 'warden'
  | 'gunship'
  | 'skyfortress'
  | 'howitzer'
  | 'railgun'
  | 'trickster'
  | 'phantom'
  | 'burrower'
  | 'devourer'
  | 'swarmling'
  | 'spitter'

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

export interface BurrowDef {
  // Extra damage of the first shot after surfacing, in percent.
  ambushBonusPercent: number
  // A buried unit surfaces on its own when a visible enemy gets this close.
  ambushRange: number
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
  // Cases within which this unit unmasks Illusions and buried units; 0 for none.
  detect: number
  burrow: BurrowDef | null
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
  detect: 0,
  burrow: null,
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
    detect: 4,
    tier: 2,
    layer: 'air',
    moveTicksPerCost: 3,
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
    ore: 190,
    crystal: 70,
    produceTicks: 150,
    population: 2,
    hp: 105,
    armor: 1,
    armorClass: 'heavy',
    shield: 55,
    shieldRegen: 1,
    vision: 6,
    tier: 2,
    faction: 'guardians',
    detect: 3,
    attack: { damage: 10, type: 'energy', range: 3, minRange: 0, cooldown: 8, splash: 0, indirect: false, targets: BOTH },
  },
  gunship: {
    ...base,
    id: 'gunship',
    ore: 120,
    crystal: 25,
    produceTicks: 130,
    population: 2,
    hp: 80,
    armor: 1,
    vision: 7,
    tier: 2,
    layer: 'air',
    faction: 'aerians',
    moveTicksPerCost: 3,
    attack: { damage: 9, type: 'energy', range: 3, minRange: 0, cooldown: 7, splash: 0, indirect: false, targets: BOTH },
  },
  skyfortress: {
    ...base,
    id: 'skyfortress',
    ore: 260,
    crystal: 120,
    produceTicks: 260,
    population: 4,
    hp: 350,
    armor: 2,
    armorClass: 'heavy',
    vision: 6,
    tier: 3,
    elite: true,
    layer: 'air',
    faction: 'aerians',
    moveTicksPerCost: 6,
    attack: { damage: 28, type: 'explosive', range: 4, minRange: 0, cooldown: 18, splash: 1, indirect: false, targets: GROUND },
  },
  howitzer: {
    ...base,
    id: 'howitzer',
    ore: 190,
    crystal: 20,
    produceTicks: 170,
    population: 3,
    hp: 60,
    vision: 5,
    tier: 2,
    faction: 'artillerists',
    moveTicksPerCost: 8,
    attack: { damage: 40, type: 'explosive', range: 11, minRange: 4, cooldown: 40, splash: 1, indirect: true, targets: GROUND },
  },
  railgun: {
    ...base,
    id: 'railgun',
    ore: 240,
    crystal: 130,
    produceTicks: 250,
    population: 4,
    hp: 160,
    armor: 2,
    armorClass: 'heavy',
    vision: 6,
    tier: 3,
    elite: true,
    faction: 'artillerists',
    moveTicksPerCost: 8,
    attack: { damage: 90, type: 'energy', range: 9, minRange: 2, cooldown: 45, splash: 0, indirect: false, targets: BOTH },
  },
  trickster: {
    ...base,
    id: 'trickster',
    ore: 85,
    crystal: 10,
    produceTicks: 100,
    hp: 100,
    vision: 6,
    tier: 2,
    faction: 'illusionists',
    attack: { damage: 11, type: 'energy', range: 4, minRange: 0, cooldown: 7, splash: 0, indirect: false, targets: BOTH },
  },
  phantom: {
    ...base,
    id: 'phantom',
    ore: 200,
    crystal: 110,
    produceTicks: 220,
    population: 3,
    hp: 160,
    armor: 1,
    vision: 7,
    detect: 3,
    tier: 3,
    elite: true,
    faction: 'illusionists',
    attack: { damage: 16, type: 'energy', range: 5, minRange: 0, cooldown: 10, splash: 0, indirect: false, targets: BOTH },
  },
  burrower: {
    ...base,
    id: 'burrower',
    ore: 100,
    produceTicks: 90,
    hp: 70,
    vision: 4,
    faction: 'burrowers',
    moveTicksPerCost: 5,
    burrow: { ambushBonusPercent: 100, ambushRange: 2 },
    attack: { damage: 12, type: 'kinetic', range: 1, minRange: 0, cooldown: 8, splash: 0, indirect: false, targets: GROUND },
  },
  devourer: {
    ...base,
    id: 'devourer',
    ore: 230,
    crystal: 120,
    produceTicks: 240,
    population: 3,
    hp: 280,
    armor: 2,
    armorClass: 'heavy',
    vision: 5,
    tier: 3,
    elite: true,
    faction: 'burrowers',
    moveTicksPerCost: 6,
    burrow: { ambushBonusPercent: 100, ambushRange: 2 },
    attack: { damage: 35, type: 'explosive', range: 1, minRange: 0, cooldown: 15, splash: 1, indirect: false, targets: GROUND },
  },
  swarmling: {
    ...base,
    id: 'swarmling',
    ore: 30,
    produceTicks: 30,
    hp: 33,
    vision: 5,
    faction: 'swarm',
    moveTicksPerCost: 3,
    attack: { damage: 6, type: 'kinetic', range: 1, minRange: 0, cooldown: 5, splash: 0, indirect: false, targets: GROUND },
  },
  spitter: {
    ...base,
    id: 'spitter',
    ore: 60,
    crystal: 10,
    produceTicks: 60,
    hp: 65,
    vision: 5,
    tier: 2,
    faction: 'swarm',
    moveTicksPerCost: 3,
    attack: { damage: 6, type: 'energy', range: 3, minRange: 0, cooldown: 6, splash: 0, indirect: false, targets: BOTH },
  },
}

export const UNIT_IDS = Object.keys(UNITS) as UnitId[]
