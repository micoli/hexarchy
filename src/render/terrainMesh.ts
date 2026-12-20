import { BufferAttribute, BufferGeometry, Color, Mesh, MeshLambertMaterial } from 'three'
import { TERRAINS, type TerrainId, terrainColor } from '../content/terrains'
import { axialToWorld, HEX_DIRECTIONS } from '../shared/hex'
import { type HexMap, tileAt, tileIndex } from '../shared/hexMap'

const HEX_SCALE = 0.97
const BORDER_DEPTH = -0.6
const SIDE_SHADE = 0.55

export const tileHeight = (map: HexMap, index: number) => TERRAINS[map.terrains[index]!]!.height

const cornerOffset = (corner: number) => {
  const angle = (Math.PI / 3) * corner - Math.PI / 6
  return { x: Math.cos(angle) * HEX_SCALE, z: Math.sin(angle) * HEX_SCALE }
}

const tileTint = (index: number) => 0.92 + (((index * 2654435761) >>> 0) % 1000) / 12500

export type TerrainPalette = Partial<Record<TerrainId, number>>

export const buildTerrainGeometry = (map: HexMap, palette: TerrainPalette = {}): BufferGeometry => {
  const positions: number[] = []
  const normals: number[] = []
  const colors: number[] = []
  const corners = Array.from({ length: 6 }, (_, corner) => cornerOffset(corner))
  const color = new Color()

  const pushVertex = (x: number, y: number, z: number, normal: [number, number, number], shade: number) => {
    positions.push(x, y, z)
    normals.push(...normal)
    colors.push(color.r * shade, color.g * shade, color.b * shade)
  }

  for (let index = 0; index < map.terrains.length; index++) {
    const tile = tileAt(map, index)
    const { x: cx, z: cz } = axialToWorld(tile)
    const top = tileHeight(map, index)
    color.setHex(terrainColor(TERRAINS[map.terrains[index]!]!.id, palette)).convertSRGBToLinear()
    const tint = tileTint(index)

    for (let corner = 0; corner < 6; corner++) {
      const a = corners[corner]!
      const b = corners[(corner + 1) % 6]!
      pushVertex(cx, top, cz, [0, 1, 0], tint)
      pushVertex(cx + b.x, top, cz + b.z, [0, 1, 0], tint)
      pushVertex(cx + a.x, top, cz + a.z, [0, 1, 0], tint)

      const direction = HEX_DIRECTIONS[corner]!
      const neighborIndex = tileIndex(map, { q: tile.q + direction.q, r: tile.r + direction.r })
      const bottom = neighborIndex < 0 ? BORDER_DEPTH : tileHeight(map, neighborIndex)
      if (bottom >= top) continue
      const angle = (Math.PI / 3) * corner
      const normal: [number, number, number] = [Math.cos(angle), 0, Math.sin(angle)]
      const shade = tint * SIDE_SHADE
      pushVertex(cx + a.x, top, cz + a.z, normal, shade)
      pushVertex(cx + b.x, top, cz + b.z, normal, shade)
      pushVertex(cx + b.x, bottom, cz + b.z, normal, shade)
      pushVertex(cx + a.x, top, cz + a.z, normal, shade)
      pushVertex(cx + b.x, bottom, cz + b.z, normal, shade)
      pushVertex(cx + a.x, bottom, cz + a.z, normal, shade)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3))
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  geometry.computeBoundingSphere()
  return geometry
}

export const buildTerrainMesh = (map: HexMap, palette: TerrainPalette = {}) =>
  new Mesh(buildTerrainGeometry(map, palette), new MeshLambertMaterial({ vertexColors: true }))
