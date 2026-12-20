export interface Rng {
  next(): number
  uint32(): number
  int(maxExclusive: number): number
}

// mulberry32: tiny, fast and identical on every engine.
export const createRng = (seed: number): Rng => {
  let state = seed >>> 0
  const uint32 = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return (t ^ (t >>> 14)) >>> 0
  }
  return {
    uint32,
    next: () => uint32() / 4294967296,
    int: (maxExclusive) => Math.floor((uint32() / 4294967296) * maxExclusive),
  }
}

export const deriveSeed = (seed: number, stream: number) => {
  let h = (seed ^ Math.imul(stream + 1, 0x9e3779b1)) >>> 0
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}
