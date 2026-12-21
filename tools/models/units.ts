import { rotate } from './mesh.ts'
import type { Part } from './mesh.ts'
import { animated, box, cone, cyl, lathe, team } from './kit.ts'

const tracks = (w: number, d: number, h = 0.12) => [-1, 1].map((s) => box((s * w) / 2, 0, 0, 0.14, d, h, 'dark'))
const legs = (w: number, d: number, h: number, color: 'steel' | 'chitin_dark' = 'steel') =>
  [-1, 1].flatMap((sx) => [-1, 1].map((sy) => box((sx * w) / 2, (sy * d) / 2, 0, 0.07, 0.07, h, color)))
const barrel = (z: number, length: number, r = 0.035, y = 0): Part => rotate(cyl(0, y, z, r, length, 'iron', 6), 90, 'X')

export const worker = (): Part[] => [
  ...tracks(0.42, 0.5),
  ...team([box(0, 0, 0.1, 0.4, 0.46, 0.18, 'team')]),
  box(0, 0.06, 0.28, 0.26, 0.26, 0.16, 'steel'),
  box(0, -0.06, 0.34, 0.2, 0.1, 0.07, 'glass'),
  box(0, -0.32, 0.16, 0.08, 0.2, 0.06, 'brass'),
  box(0, -0.4, 0.12, 0.2, 0.06, 0.05, 'iron'),
]

export const infantry = (): Part[] => [
  box(-0.07, 0, 0, 0.09, 0.1, 0.22, 'dark'),
  box(0.07, 0, 0, 0.09, 0.1, 0.22, 'dark'),
  ...team([box(0, 0, 0.22, 0.28, 0.16, 0.26, 'team', [0.9, 0.8])]),
  box(0, 0, 0.5, 0.16, 0.15, 0.15, 'steel'),
  box(0, -0.075, 0.55, 0.12, 0.02, 0.04, 'glass'),
  box(0.17, -0.1, 0.3, 0.05, 0.28, 0.06, 'iron'),
]

export const shooter = (): Part[] => [
  box(-0.07, 0, 0, 0.09, 0.1, 0.22, 'dark'),
  box(0.07, 0, 0, 0.09, 0.1, 0.22, 'dark'),
  ...team([box(0, 0, 0.22, 0.26, 0.16, 0.24, 'team')]),
  box(0, 0, 0.46, 0.15, 0.14, 0.14, 'steel'),
  box(0, -0.07, 0.5, 0.11, 0.02, 0.04, 'glass'),
  box(0.15, -0.2, 0.3, 0.05, 0.55, 0.07, 'iron'),
  box(0.15, -0.5, 0.3, 0.03, 0.1, 0.03, 'plasma'),
]

export const mortar = (): Part[] => [
  ...tracks(0.5, 0.56, 0.14),
  ...team([box(0, 0, 0.1, 0.46, 0.5, 0.14, 'team')]),
  cyl(0, 0.05, 0.24, 0.17, 0.08, 'iron', 8),
  ...animated('turret', [0, 0.05, 0.32], [rotate(cyl(0, 0.05, 0.3, 0.07, 0.5, 'iron', 8), -30, 'X')]),
  box(0, 0.2, 0.24, 0.2, 0.12, 0.1, 'steel'),
]

export const drone = (): Part[] => [
  ...team([box(0, 0, 0.5, 0.24, 0.3, 0.1, 'team', [0.6, 0.8])]),
  box(0, -0.12, 0.54, 0.1, 0.08, 0.05, 'glass'),
  box(0, 0, 0.46, 0.08, 0.2, 0.04, 'iron'),
  ...[-1, 1].flatMap((s) => [
    box(s * 0.2, 0, 0.52, 0.2, 0.06, 0.03, 'steel'),
    ...animated(`rotor${s}`, [s * 0.34, 0, 0.58], [cyl(s * 0.34, 0, 0.55, 0.12, 0.02, 'dark', 8)]),
  ]),
  box(0, 0.16, 0.53, 0.04, 0.12, 0.1, 'iron'),
]

export const titan = (): Part[] => [
  box(-0.2, 0, 0, 0.18, 0.22, 0.4, 'dark'),
  box(0.2, 0, 0, 0.18, 0.22, 0.4, 'dark'),
  box(-0.2, -0.06, 0, 0.2, 0.3, 0.08, 'iron'),
  box(0.2, -0.06, 0, 0.2, 0.3, 0.08, 'iron'),
  ...team([box(0, 0, 0.4, 0.62, 0.4, 0.4, 'team', [0.85, 0.8])]),
  box(0, 0, 0.8, 0.26, 0.24, 0.16, 'steel'),
  box(0, -0.12, 0.86, 0.2, 0.03, 0.05, 'glow'),
  box(-0.42, 0, 0.5, 0.2, 0.26, 0.3, 'iron'),
  box(0.42, 0, 0.5, 0.2, 0.26, 0.3, 'iron'),
  box(-0.42, -0.2, 0.55, 0.08, 0.4, 0.1, 'iron'),
  box(0.42, -0.2, 0.55, 0.08, 0.4, 0.1, 'iron'),
  box(-0.42, -0.42, 0.57, 0.05, 0.06, 0.05, 'plasma'),
  box(0.42, -0.42, 0.57, 0.05, 0.06, 0.05, 'plasma'),
]

export const warden = (): Part[] => [
  box(-0.16, 0, 0, 0.16, 0.2, 0.34, 'dark'),
  box(0.16, 0, 0, 0.16, 0.2, 0.34, 'dark'),
  ...team([box(0, 0, 0.34, 0.5, 0.3, 0.34, 'team', [0.85, 0.8])]),
  box(0, 0, 0.68, 0.2, 0.2, 0.14, 'steel'),
  box(0, -0.1, 0.72, 0.14, 0.02, 0.04, 'glass'),
  ...animated('shield', [0, -0.28, 0.4], [box(0, -0.28, 0.12, 0.5, 0.06, 0.56, 'plasma', [0.8, 1])]),
  box(0.3, -0.05, 0.4, 0.08, 0.08, 0.3, 'brass'),
]

export const gunship = (): Part[] => [
  ...team([box(0, 0, 0.55, 0.3, 0.7, 0.16, 'team', [0.5, 0.5])]),
  box(0, -0.2, 0.62, 0.14, 0.2, 0.1, 'glass'),
  box(0, 0.05, 0.5, 0.7, 0.2, 0.04, 'steel', [1, 0.6]),
  box(-0.3, -0.15, 0.5, 0.05, 0.3, 0.05, 'iron'),
  box(0.3, -0.15, 0.5, 0.05, 0.3, 0.05, 'iron'),
  box(0, 0.35, 0.55, 0.04, 0.16, 0.2, 'iron'),
  ...animated('rotor', [0, 0.02, 0.76], [cyl(0, 0.02, 0.72, 0.4, 0.02, 'dark', 10), cyl(0, 0.02, 0.7, 0.03, 0.05, 'iron', 6)]),
]

export const skyfortress = (): Part[] => [
  ...team([box(0, 0, 0.7, 0.8, 1.2, 0.22, 'team', [0.7, 0.6])]),
  box(0, 0, 0.92, 0.4, 0.5, 0.14, 'iron'),
  box(0, -0.15, 1.02, 0.18, 0.2, 0.08, 'glass'),
  box(0, 0.05, 0.64, 1.6, 0.4, 0.05, 'steel', [1, 0.5]),
  ...[-1, 1].flatMap((s) => [
    box(s * 0.55, 0, 0.5, 0.24, 0.5, 0.14, 'iron'),
    ...animated(`rotor${s}`, [s * 0.55, -0.1, 0.66], [cyl(s * 0.55, -0.1, 0.62, 0.22, 0.02, 'dark', 8)]),
    box(s * 0.3, -0.5, 0.74, 0.06, 0.3, 0.06, 'plasma'),
  ]),
  box(0, 0.6, 0.78, 0.06, 0.3, 0.3, 'iron'),
]

export const howitzer = (): Part[] => [
  ...tracks(0.62, 0.9, 0.18),
  ...team([box(0, 0, 0.14, 0.58, 0.8, 0.16, 'team')]),
  box(0, 0.12, 0.3, 0.4, 0.4, 0.2, 'iron'),
  ...animated('turret', [0, 0.12, 0.42], [rotate(cyl(0, 0.12, 0.42, 0.07, 0.9, 'steel', 8), -25, 'X'), box(0, 0.12, 0.38, 0.3, 0.3, 0.12, 'steel')]),
  box(0, 0.4, 0.3, 0.3, 0.1, 0.08, 'brass'),
]

export const railgun = (): Part[] => [
  ...tracks(0.52, 0.9, 0.16),
  ...team([box(0, 0, 0.12, 0.48, 0.8, 0.14, 'team')]),
  box(0, 0.1, 0.26, 0.3, 0.46, 0.16, 'iron'),
  ...[-1, 1].map((s) => box(s * 0.06, -0.4, 0.34, 0.04, 0.9, 0.05, 'steel')),
  box(0, -0.4, 0.34, 0.03, 0.9, 0.03, 'plasma'),
  box(0, 0.25, 0.42, 0.16, 0.14, 0.08, 'glass'),
]

export const trickster = (): Part[] => [
  box(-0.07, 0, 0, 0.08, 0.1, 0.2, 'dark'),
  box(0.07, 0, 0, 0.08, 0.1, 0.2, 'dark'),
  ...team([cyl(0, 0, 0.2, 0.2, 0.3, 'team', 6, 0.12)]),
  box(0, 0, 0.5, 0.14, 0.14, 0.14, 'skin'),
  cone(0, 0, 0.62, 0.14, 0.26, 'violet', 5),
  box(0.18, -0.08, 0.3, 0.1, 0.1, 0.1, 'ghost'),
]

export const phantom = (): Part[] => [
  ...team([lathe([[0, 0.1], [0.12, 0.1], [0.3, 0.3], [0.22, 0.56], [0.12, 0.7], [0, 0.78]], 7, 'team')]),
  box(-0.06, -0.15, 0.5, 0.05, 0.03, 0.06, 'ghost'),
  box(0.06, -0.15, 0.5, 0.05, 0.03, 0.06, 'ghost'),
  cone(0, 0.24, 0.1, 0.1, 0.26, 'ghost', 5),
]

export const burrower = (): Part[] => [
  ...team([box(0, 0, 0.1, 0.5, 0.7, 0.26, 'team', [0.8, 0.5])]),
  cone(0, -0.42, 0.08, 0.16, 0.3, 'brass', 6),
  ...[-1, 1].flatMap((s) => [0.18, 0, -0.18].map((y) => box(s * 0.3, y, 0.02, 0.2, 0.1, 0.08, 'earth_dark'))),
  box(0, 0.1, 0.34, 0.18, 0.3, 0.1, 'earth'),
  box(0, -0.2, 0.28, 0.1, 0.04, 0.05, 'glow'),
]

export const devourer = (): Part[] => [
  ...team([box(0, 0, 0.14, 0.76, 1, 0.4, 'team', [0.7, 0.6])]),
  box(0, -0.52, 0.12, 0.5, 0.22, 0.34, 'flesh'),
  ...[-0.2, -0.1, 0, 0.1, 0.2].map((x) => cone(x, -0.62, 0.3, 0.04, 0.14, 'white', 4)),
  ...[-1, 1].flatMap((s) => [0.3, 0, -0.3].map((y) => box(s * 0.42, y, 0, 0.2, 0.12, 0.12, 'earth_dark'))),
  ...[-0.25, 0, 0.25].map((y) => cone(0, y, 0.52, 0.08, 0.18, 'earth_dark', 4)),
]

export const swarmling = (): Part[] => [
  ...team([box(0, 0, 0.1, 0.22, 0.34, 0.14, 'team', [0.7, 0.7])]),
  box(0, -0.2, 0.12, 0.14, 0.12, 0.12, 'chitin'),
  box(-0.04, -0.27, 0.16, 0.03, 0.02, 0.03, 'glow'),
  box(0.04, -0.27, 0.16, 0.03, 0.02, 0.03, 'glow'),
  ...[-1, 1].flatMap((s) => [-0.1, 0, 0.1].map((y) => box(s * 0.14, y, 0, 0.1, 0.03, 0.1, 'chitin_dark'))),
  cone(0, 0.2, 0.1, 0.05, 0.12, 'chitin_dark', 4),
]

export const spitter = (): Part[] => [
  ...team([box(0, 0, 0.16, 0.34, 0.5, 0.22, 'team', [0.75, 0.7])]),
  box(0, -0.28, 0.2, 0.16, 0.16, 0.16, 'chitin'),
  box(0, -0.37, 0.24, 0.08, 0.05, 0.06, 'acid'),
  box(0, 0.22, 0.34, 0.2, 0.22, 0.16, 'acid'),
  ...[-1, 1].flatMap((s) => [-0.14, 0.1].map((y) => box(s * 0.2, y, 0, 0.08, 0.04, 0.16, 'chitin_dark'))),
]

export const UNITS: Record<string, () => Part[]> = {
  worker,
  infantry,
  shooter,
  mortar,
  drone,
  titan,
  warden,
  gunship,
  skyfortress,
  howitzer,
  railgun,
  trickster,
  phantom,
  burrower,
  devourer,
  swarmling,
  spitter,
}
