import type { AbilityId } from '../content/abilities'
import type { BuildingId } from '../content/buildings'
import type { Stance } from '../content/combat'
import type { BotDifficulty } from '../content/netRules'
import type { UnitId } from '../content/units'
import type { Axial } from './hex'

export type TargetKind = 'unit' | 'building'

export type Order =
  | { kind: 'move'; unitIds: readonly number[]; target: Axial }
  | { kind: 'collect'; unitIds: readonly number[]; depositId: number }
  | { kind: 'construct'; unitIds: readonly number[]; buildingId: number }
  | { kind: 'build'; unitId: number; building: BuildingId; tile: Axial }
  | { kind: 'produce'; buildingId: number; unit: UnitId }
  | { kind: 'rally'; buildingId: number; tile: Axial }
  | { kind: 'attack'; unitIds: readonly number[]; targetKind: TargetKind; targetId: number }
  | { kind: 'amove'; unitIds: readonly number[]; target: Axial }
  | { kind: 'stop'; unitIds: readonly number[] }
  | { kind: 'stance'; unitIds: readonly number[]; stance: Stance }
  | { kind: 'research' }
  // Fires an active Capacité signature of the Camp at a Case or at one of its units.
  | { kind: 'ability'; ability: AbilityId; tile?: Axial; unitId?: number }
  | { kind: 'burrow'; unitIds: readonly number[]; burrowed: boolean }
  // Host-only: hands a Camp to a Bot of the given difficulty, or back to its human. Logged so that a replay agrees.
  | { kind: 'control'; bot: BotDifficulty | null }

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
  | 'elite-cap'
  | 'max-tier'
  | 'research-busy'
  | 'on-cooldown'

export interface SimEvent {
  tick: number
  kind: 'rejected'
  reason: RejectReason
  camp: number
}
