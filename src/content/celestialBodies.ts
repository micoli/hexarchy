import type { TerrainId } from './terrains'

export interface CelestialBodyDef {
  id: string
  noiseScale: number
  waterLevel: number
  ridgeLevel: number
  dominant: TerrainId
  // Checked in order against the patch noise: the first threshold reached wins, otherwise the dominant terrain stays.
  secondary: readonly { terrain: TerrainId; threshold: number }[]
}

export const CELESTIAL_BODIES = [
  {
    id: 'cinder-moon',
    noiseScale: 0.13,
    waterLevel: 0.37,
    ridgeLevel: 0.7,
    dominant: 'regolith',
    secondary: [
      { terrain: 'rubble', threshold: 0.7 },
      { terrain: 'dust', threshold: 0.55 },
    ],
  },
] as const satisfies readonly CelestialBodyDef[]

export type CelestialBodyId = (typeof CELESTIAL_BODIES)[number]['id']

export const DEFAULT_BODY_ID: CelestialBodyId = 'cinder-moon'

export const findCelestialBody = (id: string): CelestialBodyDef => CELESTIAL_BODIES.find((body) => body.id === id) ?? CELESTIAL_BODIES[0]
