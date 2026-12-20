import type { BuildingId } from '../content/buildings'
import type { ResourceId } from '../content/resources'
import type { UnitId } from '../content/units'
import type { Axial } from './hex'

export interface UnitSnapshot {
  id: number
  camp: number
  kind: UnitId
  tile: Axial
  next: Axial | null
  progress: number
  duration: number
  carried: number
}

export interface BuildingSnapshot {
  id: number
  camp: number
  kind: BuildingId
  tile: Axial
  complete: boolean
  buildProgress: number
  queue: UnitId[]
  produceProgress: number
  rally: Axial | null
}

export interface DepositSnapshot {
  id: number
  tile: Axial
  resource: ResourceId
  amount: number
}

export interface CampSnapshot {
  id: number
  ore: number
  crystal: number
  tier: number
  population: number
  populationCap: number
}

export interface Snapshot {
  tick: number
  camps: CampSnapshot[]
  units: UnitSnapshot[]
  buildings: BuildingSnapshot[]
  deposits: DepositSnapshot[]
}
