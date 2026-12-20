import type { UnitId } from './units'

export type BuildingId = 'hq' | 'refinery' | 'barracks' | 'generator'

export interface BuildingDef {
  id: BuildingId
  ore: number
  crystal: number
  buildTicks: number
  hp: number
  influenceRadius: number
  populationBonus: number
  produces: readonly UnitId[]
  dropOff: boolean
  buildable: boolean
}

export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  hq: {
    id: 'hq',
    ore: 0,
    crystal: 0,
    buildTicks: 0,
    hp: 1500,
    influenceRadius: 6,
    populationBonus: 10,
    produces: ['worker'],
    dropOff: false,
    buildable: false,
  },
  refinery: {
    id: 'refinery',
    ore: 100,
    crystal: 0,
    buildTicks: 80,
    hp: 400,
    influenceRadius: 3,
    populationBonus: 0,
    produces: [],
    dropOff: true,
    buildable: true,
  },
  barracks: {
    id: 'barracks',
    ore: 150,
    crystal: 0,
    buildTicks: 120,
    hp: 600,
    influenceRadius: 3,
    populationBonus: 0,
    produces: ['infantry', 'shooter'],
    dropOff: false,
    buildable: true,
  },
  generator: {
    id: 'generator',
    ore: 75,
    crystal: 0,
    buildTicks: 60,
    hp: 300,
    influenceRadius: 3,
    populationBonus: 8,
    produces: [],
    dropOff: false,
    buildable: true,
  },
}

export const BUILDABLE_IDS: readonly BuildingId[] = ['refinery', 'barracks', 'generator']
