import { box as boxPart, lathe as lathePart, type Part, prism, type Vec3 } from './mesh.ts'
import { Palette } from './palette.ts'

// Units are map cells, Z up, front on -Y; each model is centred on its hex and stands on z = 0.
export const palette = new Palette([
  ['team', '#e8e8e8', 0.1, 0.6],
  ['steel', '#b4bbc5', 0.3, 0.35],
  ['iron', '#62646e', 0.2, 0.5],
  ['dark', '#2a2c33', 0.1, 0.6],
  ['white', '#f4f4f0', 0, 0.5],
  ['skin', '#e8bd95', 0, 0.8],
  ['brass', '#c99b45', 0.3, 0.35],
  ['glass', '#7fd4ee', 0, 0.2, 0.6],
  ['glow', '#ffd25a', 0, 0.4, 1.5],
  ['plasma', '#6ae0ff', 0, 0.3, 1.5],
  ['ember', '#ff7a3a', 0, 0.5, 1.2],
  ['violet', '#8a5ad6', 0, 0.5, 0.6],
  ['ghost', '#c9b8ff', 0, 0.3, 0.8],
  ['earth', '#7a5a3a', 0, 0.9],
  ['earth_dark', '#4a3524', 0, 0.9],
  ['chitin', '#4f7a3a', 0, 0.7],
  ['chitin_dark', '#2f4a26', 0, 0.7],
  ['acid', '#a6e22e', 0, 0.4, 1],
  ['flesh', '#b04a6a', 0, 0.7],
  ['concrete', '#a3a39c', 0, 0.9],
  ['crystal', '#b57cf0', 0, 0.2, 0.5],
  ['ore', '#d9a441', 0.2, 0.6],
])

export type Color = Parameters<typeof palette.index>[0]

export const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, color: Color, taper?: readonly [number, number]) =>
  boxPart([sx, sy, sz], [x, y, z], palette.index(color), taper)

export const cyl = (x: number, y: number, z: number, r: number, h: number, color: Color, sides = 8, top?: number) =>
  prism(sides, r, h, [x, y, z], palette.index(color), top)

export const lathe = (profile: readonly (readonly [number, number])[], segments: number, color: Color, z = 0) =>
  lathePart(profile, segments, [0, 0, z], palette.index(color))

// Parts the game repaints with the camp colour, kept in their own node.
export const team = (parts: readonly Part[]): Part[] => parts.map((part) => ({ ...part, node: { name: 'team', pivot: [0, 0, 0] as Vec3 } }))

export const animated = (name: string, pivot: Vec3, parts: readonly Part[]): Part[] =>
  parts.map((part) => ({ ...part, node: { name, pivot } }))

// Bottom-up pointed cone, handy for spikes and horns.
export const cone = (x: number, y: number, z: number, r: number, h: number, color: Color, sides = 6) => cyl(x, y, z, r, h, color, sides, 0.001)
