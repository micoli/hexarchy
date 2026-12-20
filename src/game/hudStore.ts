import { create } from 'zustand'

export interface HudStats {
  tick: number
  seed: number
  bodyId: string
  unitCount: number
  selectedCount: number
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

export const useHudStore = create<HudStoreState>(() => ({
  tick: 0,
  seed: 0,
  bodyId: '',
  unitCount: 0,
  selectedCount: 0,
  selectionRect: null,
}))
