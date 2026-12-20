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
  // Tint of the zone on the map.
  color: number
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
  // Per-body tint of the terrain types, so that the same five terrains read as different biomes.
  palette: Partial<Record<TerrainId, number>>
  // Sun and sky tint of the body.
  background: number
}

export const CELESTIAL_BODIES = [
  {
    id: 'cinder-moon',
    noiseScale: 0.13,
    waterLevel: 0.37,
    ridgeLevel: 0.7,
    dominant: 'regolith',
    hazard: {
      id: 'lightning-storm',
      radius: 4,
      damagePerTick: 2,
      alertTicks: 300,
      activeTicks: 200,
      firstAlertTick: 600,
      periodTicks: 1200,
      color: 0xb8a3ff,
    },
    secondary: [
      { terrain: 'rubble', threshold: 0.7 },
      { terrain: 'dust', threshold: 0.55 },
    ],
    palette: {},
    background: 0x05080d,
  },
  {
    id: 'ember-dunes',
    noiseScale: 0.11,
    waterLevel: 0.3,
    ridgeLevel: 0.74,
    dominant: 'dust',
    hazard: {
      id: 'heat-wave',
      radius: 5,
      damagePerTick: 1,
      alertTicks: 300,
      activeTicks: 300,
      firstAlertTick: 700,
      periodTicks: 1500,
      color: 0xff7a3d,
    },
    secondary: [
      { terrain: 'rubble', threshold: 0.72 },
      { terrain: 'regolith', threshold: 0.56 },
    ],
    palette: { dust: 0xc99a5b, regolith: 0xa6794a, rubble: 0x8a4f35, ridge: 0xd9b27a, water: 0x2f6f86 },
    background: 0x140a05,
  },
  {
    id: 'glacier-moon',
    noiseScale: 0.14,
    waterLevel: 0.36,
    ridgeLevel: 0.66,
    dominant: 'regolith',
    hazard: {
      id: 'meteor-shower',
      radius: 3,
      damagePerTick: 4,
      alertTicks: 300,
      activeTicks: 100,
      firstAlertTick: 500,
      periodTicks: 900,
      color: 0xffd9a0,
    },
    secondary: [
      { terrain: 'dust', threshold: 0.66 },
      { terrain: 'rubble', threshold: 0.5 },
    ],
    palette: { regolith: 0xc9dff0, dust: 0xe8f1f8, rubble: 0x8fa9bd, ridge: 0x5f86a8, water: 0x1b4f8f },
    background: 0x050c14,
  },
  {
    id: 'toxic-world',
    noiseScale: 0.12,
    waterLevel: 0.34,
    ridgeLevel: 0.72,
    dominant: 'rubble',
    hazard: {
      id: 'radiation',
      radius: 5,
      damagePerTick: 1,
      alertTicks: 300,
      activeTicks: 300,
      firstAlertTick: 800,
      periodTicks: 1400,
      color: 0x9dff4d,
    },
    secondary: [
      { terrain: 'dust', threshold: 0.68 },
      { terrain: 'regolith', threshold: 0.52 },
    ],
    palette: { rubble: 0x5f7a45, regolith: 0x7a8f52, dust: 0x9a9a4a, ridge: 0x5a6b6b, water: 0x3c7a3a },
    background: 0x060b05,
  },
] as const satisfies readonly CelestialBodyDef[]

export type CelestialBodyId = (typeof CELESTIAL_BODIES)[number]['id']

export const DEFAULT_BODY_ID: CelestialBodyId = 'cinder-moon'

export const findCelestialBody = (id: string): CelestialBodyDef => CELESTIAL_BODIES.find((body) => body.id === id) ?? CELESTIAL_BODIES[0]
