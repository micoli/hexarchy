import { BufferAttribute, BufferGeometry, Color, Mesh, MeshBasicMaterial } from 'three'
import { axialToWorld } from '../shared/hex'
import { type HexMap, tileAt } from '../shared/hexMap'
import { tileHeight } from './terrainMesh'

const HEX_SCALE = 1.02
const FOG_LIFT = 0.06
const VERTICES_PER_TILE = 18

export const FOG_LEVELS = {
  unseen: { color: 0x02050a, alpha: 0.94 },
  remembered: { color: 0x0a121c, alpha: 0.52 },
}

export interface FogMesh {
  mesh: Mesh
  colors: Float32Array
  tiles: number
}

// A veil one hex fan per Case: black over unexplored ground, grey over what was seen but is out of sight now.
export const buildFogMesh = (map: HexMap): FogMesh => {
  const tiles = map.terrains.length
  const positions = new Float32Array(tiles * VERTICES_PER_TILE * 3)
  const colors = new Float32Array(tiles * VERTICES_PER_TILE * 4)
  const corners = Array.from({ length: 6 }, (_, corner) => {
    const angle = (Math.PI / 3) * corner - Math.PI / 6
    return { x: Math.cos(angle) * HEX_SCALE, z: Math.sin(angle) * HEX_SCALE }
  })
  let offset = 0
  for (let index = 0; index < tiles; index++) {
    const { x: cx, z: cz } = axialToWorld(tileAt(map, index))
    const y = tileHeight(map, index) + FOG_LIFT
    for (let corner = 0; corner < 6; corner++) {
      const a = corners[corner]!
      const b = corners[(corner + 1) % 6]!
      positions.set([cx, y, cz, cx + b.x, y, cz + b.z, cx + a.x, y, cz + a.z], offset)
      offset += 9
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('color', new BufferAttribute(colors, 4))
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }))
  mesh.renderOrder = 5
  mesh.frustumCulled = false
  return { mesh, colors, tiles }
}

const paint = (colors: Float32Array, tile: number, level: { color: number; alpha: number } | null) => {
  const { r, g, b } = new Color(level?.color ?? 0)
  const alpha = level?.alpha ?? 0
  for (let vertex = 0; vertex < VERTICES_PER_TILE; vertex++) {
    const at = (tile * VERTICES_PER_TILE + vertex) * 4
    colors[at] = r
    colors[at + 1] = g
    colors[at + 2] = b
    colors[at + 3] = alpha
  }
}

export const setFogLevels = (fog: FogMesh, visible: Uint8Array, explored: Uint8Array) => {
  for (let tile = 0; tile < fog.tiles; tile++) {
    paint(fog.colors, tile, visible[tile] ? null : explored[tile] ? FOG_LEVELS.remembered : FOG_LEVELS.unseen)
  }
  fog.mesh.geometry.attributes.color!.needsUpdate = true
}
