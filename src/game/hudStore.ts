import { create } from 'zustand'
import type { AbilityId } from '../content/abilities'
import type { BuildingId } from '../content/buildings'
import type { Stance } from '../content/combat'
import type { UnitId } from '../content/units'
import type { Axial } from '../shared/hex'
import type { HexMap } from '../shared/hexMap'
import type { RejectReason } from '../shared/orders'
import type { BuildingSnapshot, CampSnapshot, Outcome } from '../shared/snapshot'
import type { HudAlert } from './alerts'

export interface SelectedUnit {
  id: number
  camp: number
  kind: UnitId
  hp: number
  shield: number
  stance: Stance
  burrowed: boolean
}

export interface MinimapDot {
  camp: number
  tile: Axial
  building: boolean
}

export interface MinimapData {
  dots: MinimapDot[]
  deposits: Axial[]
  // Null when the whole map is visible (Spectateur).
  visible: Uint8Array | null
  explored: Uint8Array | null
  hazards: { tile: Axial; radius: number; phase: 'alert' | 'active' }[]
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
  selectedUnits: SelectedUnit[]
  selectedBuilding: BuildingSnapshot | null
  placing: BuildingId | null
  // An active Capacité waiting for its target on the map.
  armedAbility: AbilityId | null
  notice: Notice | null
  alerts: HudAlert[]
  // Left click will A-move the selection.
  attackMoveArmed: boolean
  // The next tap on the map pings it for the team.
  pingArmed: boolean
  // A one-finger drag draws a selection rectangle in place of panning.
  lassoArmed: boolean
  map: HexMap | null
  minimap: MinimapData | null
  campColors: number[]
  outcome: Outcome | null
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
  armedAbility: null,
  notice: null,
  alerts: [],
  attackMoveArmed: false,
  pingArmed: false,
  lassoArmed: false,
  map: null,
  minimap: null,
  campColors: [],
  outcome: null,
}

export const useHudStore = create<HudStoreState>(() => ({ ...INITIAL_HUD, selectionRect: null }))
