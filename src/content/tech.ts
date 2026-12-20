export interface ResearchDef {
  ore: number
  crystal: number
  ticks: number
}

// Cost to unlock a Palier technologique, keyed by the tier reached.
export const RESEARCH: Record<2 | 3, ResearchDef> = {
  2: { ore: 250, crystal: 100, ticks: 400 },
  3: { ore: 450, crystal: 250, ticks: 600 },
}

export const MAX_TIER = 3
