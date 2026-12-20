export type UnitId = 'worker' | 'infantry' | 'shooter'

export interface UnitDef {
  id: UnitId
  ore: number
  crystal: number
  produceTicks: number
  population: number
  hp: number
  range: number
  damage: number
  moveTicksPerCost: number
  carryCapacity: number
  builder: boolean
}

export const UNITS: Record<UnitId, UnitDef> = {
  worker: {
    id: 'worker',
    ore: 50,
    crystal: 0,
    produceTicks: 60,
    population: 1,
    hp: 40,
    range: 1,
    damage: 0,
    moveTicksPerCost: 4,
    carryCapacity: 10,
    builder: true,
  },
  infantry: {
    id: 'infantry',
    ore: 60,
    crystal: 0,
    produceTicks: 80,
    population: 1,
    hp: 80,
    range: 1,
    damage: 8,
    moveTicksPerCost: 4,
    carryCapacity: 0,
    builder: false,
  },
  shooter: {
    id: 'shooter',
    ore: 80,
    crystal: 0,
    produceTicks: 100,
    population: 1,
    hp: 55,
    range: 4,
    damage: 6,
    moveTicksPerCost: 4,
    carryCapacity: 0,
    builder: false,
  },
}
