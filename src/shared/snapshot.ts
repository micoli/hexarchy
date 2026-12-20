import type { Axial } from './hex'

export interface UnitSnapshot {
  id: number
  camp: number
  tile: Axial
  next: Axial | null
  progress: number
  duration: number
}

export interface Snapshot {
  tick: number
  units: UnitSnapshot[]
}
