import type { Part } from './mesh.ts'
import { animated, box, cone, cyl, lathe, team } from './kit.ts'

const pad = (r: number) => cyl(0, 0, 0, r, 0.05, 'concrete', 6)
const door = (y: number, w = 0.3, h = 0.28) => box(0, y, 0.05, w, 0.04, h, 'dark')

export const hq = (): Part[] => [
  pad(0.95),
  ...team([box(0, 0, 0.05, 1, 1, 0.5, 'team', [0.85, 0.85])]),
  box(0, 0, 0.55, 0.5, 0.5, 0.3, 'steel'),
  door(-0.5, 0.36, 0.34),
  box(0, 0, 0.85, 0.14, 0.14, 0.1, 'iron'),
  cyl(0, 0, 0.95, 0.015, 0.5, 'iron', 4),
  box(0, 0, 1.45, 0.06, 0.06, 0.06, 'glow'),
  ...animated('dish', [0.3, 0.3, 0.85], [cyl(0.3, 0.3, 0.85, 0.18, 0.05, 'white', 8, 0.05)]),
  ...[-1, 1].flatMap((sx) => [-1, 1].map((sy) => box(sx * 0.45, sy * 0.45, 0.05, 0.12, 0.12, 0.7, 'iron'))),
]

export const refinery = (): Part[] => [
  pad(0.9),
  ...team([box(0, 0.1, 0.05, 0.8, 0.7, 0.3, 'team')]),
  cyl(-0.3, 0.1, 0.35, 0.22, 0.45, 'steel', 8),
  cyl(0.25, 0.1, 0.35, 0.18, 0.6, 'iron', 8),
  cone(-0.3, 0.1, 0.8, 0.22, 0.14, 'steel', 8),
  box(0, -0.45, 0.05, 0.5, 0.3, 0.14, 'ore'),
  box(0, -0.3, 0.15, 0.3, 0.2, 0.1, 'ore', [0.6, 0.6]),
  ...animated('smoke', [0.25, 0.1, 0.95], [cyl(0.25, 0.1, 0.95, 0.05, 0.1, 'dark', 5)]),
]

export const barracks = (): Part[] => [
  pad(0.9),
  ...team([box(0, 0, 0.05, 1, 0.8, 0.4, 'team', [0.95, 0.9])]),
  box(0, 0, 0.45, 1.04, 0.84, 0.06, 'iron'),
  door(-0.4, 0.4, 0.3),
  box(-0.36, -0.41, 0.35, 0.1, 0.02, 0.06, 'glow'),
  box(0.36, -0.41, 0.35, 0.1, 0.02, 0.06, 'glow'),
  cyl(0.35, 0.25, 0.51, 0.02, 0.4, 'iron', 4),
  box(0.35, 0.25, 0.85, 0.2, 0.02, 0.1, 'team'),
]

export const generator = (): Part[] => [
  pad(0.8),
  ...team([box(0, 0, 0.05, 0.7, 0.7, 0.2, 'team')]),
  cyl(0, 0, 0.25, 0.28, 0.35, 'steel', 8),
  ...animated('core', [0, 0, 0.7], [cyl(0, 0, 0.6, 0.14, 0.4, 'plasma', 6)]),
  ...[0, 1, 2, 3].map((i) => box(Math.cos((i * Math.PI) / 2) * 0.34, Math.sin((i * Math.PI) / 2) * 0.34, 0.05, 0.08, 0.08, 0.9, 'iron')),
]

export const shieldGenerator = (): Part[] => [
  pad(0.85),
  ...team([cyl(0, 0, 0.05, 0.5, 0.2, 'team', 8, 0.4)]),
  cyl(0, 0, 0.25, 0.14, 0.7, 'iron', 6),
  ...animated('orb', [0, 0, 1.1], [lathe([[0, 0], [0.2, 0.1], [0.28, 0.28], [0.2, 0.46], [0, 0.56]], 8, 'plasma', 0.85)]),
  ...[0, 1, 2].map((i) => {
    const a = (i * 2 * Math.PI) / 3
    return box(Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.25, 0.06, 0.06, 0.5, 'steel', [0.5, 0.5])
  }),
]

export const airfield = (): Part[] => [
  pad(1),
  box(0, 0, 0.05, 1.5, 1.5, 0.03, 'dark'),
  box(0, 0, 0.08, 0.1, 0.9, 0.01, 'white'),
  ...team([box(-0.55, 0.3, 0.08, 0.4, 0.8, 0.45, 'team', [0.9, 0.9])]),
  box(-0.55, 0.3, 0.53, 0.44, 0.84, 0.05, 'iron'),
  cyl(0.55, -0.55, 0.08, 0.05, 0.6, 'iron', 6),
  box(0.55, -0.55, 0.68, 0.12, 0.12, 0.1, 'glass'),
  cyl(0.5, 0.5, 0.08, 0.2, 0.01, 'white', 8),
]

export const siegeWorks = (): Part[] => [
  pad(1),
  ...team([box(0, 0.1, 0.05, 1.2, 0.8, 0.45, 'team', [0.9, 0.85])]),
  box(0, 0.1, 0.5, 1.24, 0.84, 0.06, 'iron'),
  door(-0.3, 0.6, 0.34),
  ...[-1, 1].map((s) => box(s * 0.5, -0.55, 0.05, 0.14, 0.2, 0.5, 'iron')),
  box(0, -0.55, 0.55, 1.1, 0.12, 0.1, 'iron'),
  ...animated('crane', [0.4, 0.3, 0.56], [box(0.4, 0.3, 0.56, 0.08, 0.7, 0.08, 'brass')]),
  cyl(-0.45, 0.35, 0.56, 0.06, 0.4, 'dark', 6),
]

export const mirageSpire = (): Part[] => [
  pad(0.8),
  ...team([cyl(0, 0, 0.05, 0.45, 0.2, 'team', 6, 0.3)]),
  cone(0, 0, 0.25, 0.26, 1.3, 'violet', 5),
  ...animated('gem', [0, 0, 1.0], [lathe([[0, 0], [0.16, 0.14], [0, 0.34]], 4, 'ghost', 1.0)]),
  ...[0, 1, 2].map((i) => {
    const a = (i * 2 * Math.PI) / 3 + 0.5
    return cone(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.05, 0.08, 0.5, 'crystal', 4)
  }),
]

export const burrowDen = (): Part[] => [
  cyl(0, 0, 0, 0.9, 0.12, 'earth', 8, 0.7),
  ...team([cyl(0, 0, 0.1, 0.7, 0.2, 'team', 8, 0.55)]),
  cyl(0, 0, 0.3, 0.38, 0.03, 'earth_dark', 8),
  ...[0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i * 2 * Math.PI) / 6
    return box(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.05, 0.22, 0.22, 0.34, 'earth_dark', [0.5, 0.5])
  }),
  ...[0, 1, 2].map((i) => cone(Math.cos(i * 2.1) * 0.3, Math.sin(i * 2.1) * 0.3, 0.3, 0.06, 0.3, 'brass', 4)),
]

export const hive = (): Part[] => [
  cyl(0, 0, 0, 1, 0.1, 'chitin_dark', 8, 0.85),
  ...team([lathe([[0, 0.1], [0.7, 0.1], [0.78, 0.4], [0.55, 0.8], [0.2, 1.05], [0, 1.1]], 8, 'team')]),
  box(0, -0.62, 0.1, 0.26, 0.1, 0.26, 'flesh'),
  ...[0, 1, 2, 3, 4].map((i) => {
    const a = (i * 2 * Math.PI) / 5 + 0.3
    return cone(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.5, 0.1, 0.5, 'chitin', 5)
  }),
  ...animated('pulse', [0, 0, 1.1], [box(0, 0, 1.08, 0.18, 0.18, 0.18, 'acid')]),
]

export const BUILDINGS: Record<string, () => Part[]> = {
  hq,
  refinery,
  barracks,
  generator,
  shieldGenerator,
  airfield,
  siegeWorks,
  mirageSpire,
  burrowDen,
  hive,
}
