import { create } from 'zustand'
import type { BuildingId } from '../content/buildings'
import type { UnitId } from '../content/units'
import type { RejectReason } from '../shared/orders'
import type { BuildingSnapshot, CampSnapshot } from '../shared/snapshot'

export interface UnitCount {
  kind: UnitId
  count: number
}

export interface Notice {
  reason: RejectReason
  untilTick: number
}

export interface HudStats {
  tick: number
  seed: number
  bodyId: string
  duration: number
  camp: CampSnapshot | null
  selectedUnits: UnitCount[]
  selectedBuilding: BuildingSnapshot | null
  placing: BuildingId | null
  notice: Notice | null
}

export interface ScreenRect {
  x: number
  y: number
  width: number
  height: number
}

interface HudStoreState extends HudStats {
  selectionRect: ScreenRect | null
}

export const INITIAL_HUD: HudStats = {
  tick: 0,
  seed: 0,
  bodyId: '',
  duration: 0,
  camp: null,
  selectedUnits: [],
  selectedBuilding: null,
  placing: null,
  notice: null,
}

export const useHudStore = create<HudStoreState>(() => ({ ...INITIAL_HUD, selectionRect: null }))
