const hashLattice = (seed: number, x: number, y: number) => {
  let h = (seed ^ Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1)) >>> 0
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}

const smooth = (t: number) => t * t * (3 - 2 * t)

export const valueNoise = (seed: number, x: number, y: number) => {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const tx = smooth(x - x0)
  const ty = smooth(y - y0)
  const top = hashLattice(seed, x0, y0) * (1 - tx) + hashLattice(seed, x0 + 1, y0) * tx
  const bottom = hashLattice(seed, x0, y0 + 1) * (1 - tx) + hashLattice(seed, x0 + 1, y0 + 1) * tx
  return top * (1 - ty) + bottom * ty
}

export const fractalNoise = (seed: number, x: number, y: number, octaves = 3) => {
  let total = 0
  let amplitude = 1
  let weight = 0
  let frequency = 1
  for (let octave = 0; octave < octaves; octave++) {
    total += valueNoise(seed + octave, x * frequency, y * frequency) * amplitude
    weight += amplitude
    amplitude /= 2
    frequency *= 2
  }
  return total / weight
}
