import type { CelestialBodyDef } from '../content/celestialBodies'
import { START_CLEARING_RADIUS } from '../content/startLayout'
import { terrainIndex } from '../content/terrains'
import { type Axial, hexDistance } from '../shared/hex'
import { type HexMap, mapCenter, offsetToAxial } from '../shared/hexMap'
import { fractalNoise } from './noise'
import { createRng } from './rng'

export interface MapConfig {
  seed: number
  body: CelestialBodyDef
  width: number
  height: number
  clearings?: readonly Axial[]
}

const ROW_SPACING = 0.8660254037844386

export const generateMap = ({ seed, body, width, height, clearings }: MapConfig): HexMap => {
  const rng = createRng(seed)
  const elevationSeed = rng.uint32()
  const patchSeed = rng.uint32()
  const dominant = terrainIndex(body.dominant)
  const water = terrainIndex('water')
  const ridge = terrainIndex('ridge')
  const secondary = body.secondary.map(({ terrain, threshold }) => ({ index: terrainIndex(terrain), threshold }))
  const map: HexMap = { width, height, terrains: new Uint8Array(width * height) }
  const flattened = clearings ?? [mapCenter(map)]

  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const x = (col + (row & 1) * 0.5) * body.noiseScale
      const y = row * ROW_SPACING * body.noiseScale
      const elevation = fractalNoise(elevationSeed, x, y)
      map.terrains[row * width + col] = pickTerrain(elevation, fractalNoise(patchSeed, x * 1.7, y * 1.7))
    }
  }

  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const tile = offsetToAxial(col, row)
      if (flattened.some((clearing) => hexDistance(tile, clearing) <= START_CLEARING_RADIUS)) map.terrains[row * width + col] = dominant
    }
  }
  return map

  function pickTerrain(elevation: number, patch: number) {
    if (elevation < body.waterLevel) return water
    if (elevation > body.ridgeLevel) return ridge
    return secondary.find(({ threshold }) => patch >= threshold)?.index ?? dominant
  }
}
