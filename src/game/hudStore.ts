import { create } from 'zustand'

export interface HudState {
  tick: number
  seed: number
  bodyId: string
  unitCount: number
  selectedCount: number
}

export const useHudStore = create<HudState>(() => ({ tick: 0, seed: 0, bodyId: '', unitCount: 0, selectedCount: 0 }))
