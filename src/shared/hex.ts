export interface Axial {
  q: number
  r: number
}

// Ordered so that direction i points at the middle of the edge between corners i and i + 1 of a pointy-top hex.
export const HEX_DIRECTIONS: readonly Axial[] = [
  { q: 1, r: 0 },
  { q: 0, r: 1 },
  { q: -1, r: 1 },
  { q: -1, r: 0 },
  { q: 0, r: -1 },
  { q: 1, r: -1 },
]

const SQRT3 = Math.sqrt(3)

export const hexEquals = (a: Axial, b: Axial) => a.q === b.q && a.r === b.r

export const hexDistance = (a: Axial, b: Axial) => {
  const dq = a.q - b.q
  const dr = a.r - b.r
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2
}

export const hexNeighbors = ({ q, r }: Axial): Axial[] => HEX_DIRECTIONS.map((d) => ({ q: q + d.q, r: r + d.r }))

export const hexRound = (q: number, r: number): Axial => {
  const s = -q - r
  let rq = Math.round(q)
  let rr = Math.round(r)
  const rs = Math.round(s)
  const dq = Math.abs(rq - q)
  const dr = Math.abs(rr - r)
  const ds = Math.abs(rs - s)
  if (dq > dr && dq > ds) rq = -rr - rs
  else if (dr > ds) rr = -rq - rs
  return { q: rq || 0, r: rr || 0 }
}

export const axialToWorld = ({ q, r }: Axial) => ({ x: SQRT3 * (q + r / 2), z: 1.5 * r })

export const worldToAxial = (x: number, z: number): Axial => hexRound((SQRT3 / 3) * x - z / 3, (2 / 3) * z)
