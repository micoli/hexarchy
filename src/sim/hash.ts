export interface Hasher {
  int(value: number): void
  bytes(values: Uint8Array): void
  result(): number
}

// FNV-1a over integers; every simulated quantity is an integer so the hash is stable across engines.
export const createHasher = (): Hasher => {
  let hash = 0x811c9dc5
  const byte = (value: number) => {
    hash = Math.imul(hash ^ (value & 0xff), 0x01000193)
  }
  return {
    int: (value) => {
      byte(value)
      byte(value >>> 8)
      byte(value >>> 16)
      byte(value >>> 24)
    },
    bytes: (values) => {
      for (const value of values) byte(value)
    },
    result: () => hash >>> 0,
  }
}

export const hashMapTerrain = (width: number, height: number, terrains: Uint8Array) => {
  const hasher = createHasher()
  hasher.int(width)
  hasher.int(height)
  hasher.bytes(terrains)
  return hasher.result()
}
