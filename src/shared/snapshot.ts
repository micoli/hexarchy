import type { BuildingId } from '../content/buildings'
import type { Stance } from '../content/combat'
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
  constructing: boolean
  workTile: Axial | null
  hp: number
  shield: number
  stance: Stance
  burrowed: boolean
  // Own side and Spectateur only: a rival sees an Illusion as a real unit.
  illusion: boolean
  // Camps that currently unmask this unit while it is buried; the Hôte drops it for everyone else.
  detectedBy: number[]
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
  hp: number
  shield: number
}

export interface DepositSnapshot {
  id: number
  tile: Axial
  resource: ResourceId
  amount: number
}

export interface CampSnapshot {
  id: number
  factionId: string
  ore: number
  crystal: number
  tier: number
  population: number
  populationCap: number
  eliteCount: number
  eliminated: boolean
  // Tier being researched, or 0.
  researchTier: number
  researchProgress: number
  // Ticks left before each active Capacité can be fired again; 0 when ready.
  abilityCooldowns: number[]
}

// One bit per tile, see shared/bits.
export interface FogSnapshot {
  visible: string
  explored: string
}

export interface ShotSnapshot {
  shooter: number
  camp: number
  from: Axial
  to: Axial
  indirect: boolean
}

export type BlastKind = 'damage' | 'shield' | 'heal' | 'haste' | 'illusion' | 'spawn'

export interface BlastSnapshot {
  camp: number
  tile: Axial
  radius: number
  kind: BlastKind
}

export interface HazardSnapshot {
  id: number
  // Danger environnemental of the Corps céleste, for its look and name.
  kind: string
  tile: Axial
  radius: number
  phase: 'alert' | 'active'
  ticksLeft: number
}

export interface ScoreLine {
  camp: number
  crystal: number
  territory: number
  kills: number
  buildings: number
  points: number
}

export interface Outcome {
  reason: 'elimination' | 'points'
  // Null for a draw.
  winner: number | null
  scores: ScoreLine[]
}

export interface Snapshot {
  tick: number
  camps: CampSnapshot[]
  units: UnitSnapshot[]
  buildings: BuildingSnapshot[]
  deposits: DepositSnapshot[]
  // Indexed by Camp. The sim fills every entry; `snapshotFor` keeps only the viewer's own.
  fog: (FogSnapshot | null)[]
  shots: ShotSnapshot[]
  blasts: BlastSnapshot[]
  hazards: HazardSnapshot[]
  outcome: Outcome | null
}

export const INITIAL_SNAPSHOT: Snapshot = {
  tick: 0,
  camps: [],
  units: [],
  buildings: [],
  deposits: [],
  fog: [],
  shots: [],
  blasts: [],
  hazards: [],
  outcome: null,
}
