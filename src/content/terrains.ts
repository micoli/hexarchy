export interface TerrainDef {
  id: string
  passable: boolean
  moveCost: number
  defenseBonus: number
  visionModifier: number
  // A ridge hides what lies behind it from direct fire, unless the shooter or the target stands on high ground.
  blocksSight: boolean
  height: number
  color: number
}

export const TERRAINS = [
  { id: 'regolith', passable: true, moveCost: 1, defenseBonus: 0, visionModifier: 0, blocksSight: false, height: 0.2, color: 0x7a90a4 },
  { id: 'dust', passable: true, moveCost: 1.5, defenseBonus: 0, visionModifier: -1, blocksSight: false, height: 0.12, color: 0x8a7b5e },
  { id: 'rubble', passable: true, moveCost: 2, defenseBonus: 0.15, visionModifier: 0, blocksSight: false, height: 0.3, color: 0x6a5651 },
  { id: 'ridge', passable: true, moveCost: 3, defenseBonus: 0.3, visionModifier: 1, blocksSight: true, height: 0.7, color: 0xa9bccd },
  {
    id: 'water',
    passable: false,
    moveCost: Number.POSITIVE_INFINITY,
    defenseBonus: 0,
    visionModifier: 0,
    blocksSight: false,
    height: 0,
    color: 0x1c5a8a,
  },
] as const satisfies readonly TerrainDef[]

export type TerrainId = (typeof TERRAINS)[number]['id']

export const terrainColor = (id: TerrainId, palette: Partial<Record<TerrainId, number>> = {}) =>
  palette[id] ?? TERRAINS.find((terrain) => terrain.id === id)!.color

export const terrainIndex = (id: TerrainId) => TERRAINS.findIndex((terrain) => terrain.id === id)

export const MIN_MOVE_COST = Math.min(...TERRAINS.filter((terrain) => terrain.passable).map((terrain) => terrain.moveCost))
