import type { BuildingId } from '../content/buildings'
import type { UnitId } from '../content/units'
import type { Axial } from './hex'

export type Order =
  | { kind: 'move'; unitIds: readonly number[]; target: Axial }
  | { kind: 'collect'; unitIds: readonly number[]; depositId: number }
  | { kind: 'build'; unitId: number; building: BuildingId; tile: Axial }
  | { kind: 'produce'; buildingId: number; unit: UnitId }
  | { kind: 'rally'; buildingId: number; tile: Axial }

export interface TimedOrder {
  tick: number
  camp: number
  order: Order
}

export type RejectReason =
  | 'invalid'
  | 'tile-occupied'
  | 'out-of-influence'
  | 'insufficient-resources'
  | 'tier-locked'
  | 'queue-full'
  | 'population-cap'
  | 'not-built'

export interface SimEvent {
  tick: number
  kind: 'rejected'
  reason: RejectReason
  camp: number
}
