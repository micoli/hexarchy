const HEX = '0123456789abcdef'

// One tile per bit, four tiles per hex digit: compact and safe inside JSON.
export const encodeBits = (flags: Uint8Array): string => {
  let out = ''
  for (let i = 0; i < flags.length; i += 4) {
    out += HEX[(flags[i]! & 1) | ((flags[i + 1] ?? 0) << 1) | ((flags[i + 2] ?? 0) << 2) | ((flags[i + 3] ?? 0) << 3)]
  }
  return out
}

export const decodeBits = (encoded: string, length: number): Uint8Array => {
  const flags = new Uint8Array(length)
  for (let i = 0; i < encoded.length; i++) {
    const nibble = Number.parseInt(encoded[i]!, 16)
    for (let bit = 0; bit < 4 && i * 4 + bit < length; bit++) flags[i * 4 + bit] = (nibble >> bit) & 1
  }
  return flags
}
