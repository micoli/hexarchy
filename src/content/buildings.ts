import type { ArmorClass } from './combat'
import type { FactionId } from './factions'
import type { UnitId } from './units'

export type BuildingId = 'hq' | 'refinery' | 'barracks' | 'generator' | 'shieldGenerator'

export interface ZoneShieldDef {
  // Cases around the building (its own Case included) whose occupants it protects.
  radius: number
}

export interface BuildingDef {
  id: BuildingId
  ore: number
  crystal: number
  buildTicks: number
  hp: number
  armor: number
  armorClass: ArmorClass
  shield: number
  shieldRegen: number
  vision: number
  influenceRadius: number
  populationBonus: number
  produces: readonly UnitId[]
  dropOff: boolean
  buildable: boolean
  tier: 1 | 2 | 3
  faction: FactionId | null
  zoneShield: ZoneShieldDef | null
}

const base = {
  crystal: 0,
  armor: 2,
  armorClass: 'heavy',
  shield: 0,
  shieldRegen: 0,
  populationBonus: 0,
  produces: [],
  dropOff: false,
  buildable: true,
  tier: 1,
  faction: null,
  zoneShield: null,
} as const satisfies Partial<BuildingDef>

export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  hq: {
    ...base,
    id: 'hq',
    ore: 0,
    buildTicks: 0,
    hp: 1500,
    armor: 4,
    vision: 7,
    influenceRadius: 6,
    populationBonus: 10,
    produces: ['worker'],
    dropOff: true,
    buildable: false,
  },
  refinery: { ...base, id: 'refinery', ore: 100, buildTicks: 80, hp: 400, vision: 4, influenceRadius: 3, dropOff: true },
  barracks: {
    ...base,
    id: 'barracks',
    ore: 150,
    buildTicks: 120,
    hp: 600,
    vision: 5,
    influenceRadius: 3,
    produces: ['infantry', 'shooter', 'mortar', 'drone', 'titan', 'warden'],
  },
  generator: { ...base, id: 'generator', ore: 75, buildTicks: 60, hp: 300, vision: 4, influenceRadius: 3, populationBonus: 8 },
  shieldGenerator: {
    ...base,
    id: 'shieldGenerator',
    ore: 125,
    buildTicks: 90,
    hp: 250,
    shield: 300,
    shieldRegen: 2,
    vision: 5,
    influenceRadius: 3,
    faction: 'guardians',
    zoneShield: { radius: 1 },
  },
}

export const BUILDABLE_IDS: readonly BuildingId[] = ['refinery', 'barracks', 'generator', 'shieldGenerator']
