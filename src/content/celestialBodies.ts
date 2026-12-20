import type { TerrainId } from './terrains'

export interface HazardDef {
  id: string
  radius: number
  damagePerTick: number
  // Ticks between the Alerte and the activation, then how long the zone stays active.
  alertTicks: number
  activeTicks: number
  firstAlertTick: number
  periodTicks: number
}

export interface CelestialBodyDef {
  id: string
  noiseScale: number
  waterLevel: number
  ridgeLevel: number
  dominant: TerrainId
  hazard: HazardDef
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
    hazard: { id: 'cinder-storm', radius: 4, damagePerTick: 2, alertTicks: 300, activeTicks: 200, firstAlertTick: 600, periodTicks: 1200 },
    secondary: [
      { terrain: 'rubble', threshold: 0.7 },
      { terrain: 'dust', threshold: 0.55 },
    ],
  },
] as const satisfies readonly CelestialBodyDef[]

export type CelestialBodyId = (typeof CELESTIAL_BODIES)[number]['id']

export const DEFAULT_BODY_ID: CelestialBodyId = 'cinder-moon'

export const findCelestialBody = (id: string): CelestialBodyDef => CELESTIAL_BODIES.find((body) => body.id === id) ?? CELESTIAL_BODIES[0]
