import type { Axial } from './hex'

// Rectangular map in odd-row offset layout, stored row by row; each cell holds an index into the terrain table.
export interface HexMap {
  width: number
  height: number
  terrains: Uint8Array
}

export const offsetToAxial = (col: number, row: number): Axial => ({ q: col - (row - (row & 1)) / 2, r: row })

export const tileIndex = (map: HexMap, { q, r }: Axial) => {
  const col = q + (r - (r & 1)) / 2
  if (col < 0 || col >= map.width || r < 0 || r >= map.height) return -1
  return r * map.width + col
}

export const tileAt = (map: HexMap, index: number): Axial => offsetToAxial(index % map.width, Math.floor(index / map.width))

export const mapCenter = (map: HexMap): Axial => offsetToAxial(Math.floor(map.width / 2), Math.floor(map.height / 2))
