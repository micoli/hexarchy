import { MIN_MOVE_COST, TERRAINS } from '../content/terrains'
import { type Axial, HEX_DIRECTIONS, hexDistance } from '../shared/hex'
import { type HexMap, tileAt, tileIndex } from '../shared/hexMap'

interface QueueEntry {
  f: number
  h: number
  index: number
}

const compare = (a: QueueEntry, b: QueueEntry) => a.f - b.f || a.h - b.h || a.index - b.index

const push = (heap: QueueEntry[], entry: QueueEntry) => {
  heap.push(entry)
  let child = heap.length - 1
  while (child > 0) {
    const parent = (child - 1) >> 1
    if (compare(heap[child]!, heap[parent]!) >= 0) return
    ;[heap[child], heap[parent]] = [heap[parent]!, heap[child]!]
    child = parent
  }
}

const pop = (heap: QueueEntry[]) => {
  const top = heap[0]!
  const last = heap.pop()!
  if (heap.length === 0) return top
  heap[0] = last
  let parent = 0
  for (;;) {
    const left = parent * 2 + 1
    const right = left + 1
    let smallest = parent
    if (left < heap.length && compare(heap[left]!, heap[smallest]!) < 0) smallest = left
    if (right < heap.length && compare(heap[right]!, heap[smallest]!) < 0) smallest = right
    if (smallest === parent) return top
    ;[heap[parent], heap[smallest]] = [heap[smallest]!, heap[parent]!]
    parent = smallest
  }
}

export const isPassable = (map: HexMap, index: number) => TERRAINS[map.terrains[index]!]!.passable

export const moveCostAt = (map: HexMap, index: number) => TERRAINS[map.terrains[index]!]!.moveCost

export type BlockedPredicate = (index: number) => boolean

// Returns the steps after `start`. When the goal cannot be reached, ends on the reachable tile closest to it.
export const findPath = (map: HexMap, start: Axial, goal: Axial, isBlocked: BlockedPredicate = () => false): Axial[] => {
  const startIndex = tileIndex(map, start)
  if (startIndex < 0 || tileIndex(map, goal) < 0) return []

  const size = map.width * map.height
  const cost = new Float64Array(size).fill(Number.POSITIVE_INFINITY)
  const cameFrom = new Int32Array(size).fill(-1)
  const closed = new Uint8Array(size)
  const heap: QueueEntry[] = []
  const goalIndex = tileIndex(map, goal)

  let bestIndex = startIndex
  let bestDistance = hexDistance(start, goal)
  cost[startIndex] = 0
  push(heap, { f: bestDistance * MIN_MOVE_COST, h: bestDistance, index: startIndex })

  while (heap.length > 0) {
    const { index } = pop(heap)
    if (closed[index]) continue
    closed[index] = 1
    if (index === goalIndex) {
      bestIndex = index
      break
    }
    const tile = tileAt(map, index)
    const distance = hexDistance(tile, goal)
    if (distance < bestDistance || (distance === bestDistance && cost[index]! < cost[bestIndex]!)) {
      bestDistance = distance
      bestIndex = index
    }
    for (const direction of HEX_DIRECTIONS) {
      const neighbor = { q: tile.q + direction.q, r: tile.r + direction.r }
      const neighborIndex = tileIndex(map, neighbor)
      if (neighborIndex < 0 || closed[neighborIndex] || !isPassable(map, neighborIndex) || isBlocked(neighborIndex)) continue
      const candidate = cost[index]! + moveCostAt(map, neighborIndex)
      if (candidate >= cost[neighborIndex]!) continue
      cost[neighborIndex] = candidate
      cameFrom[neighborIndex] = index
      const h = hexDistance(neighbor, goal)
      push(heap, { f: candidate + h * MIN_MOVE_COST, h, index: neighborIndex })
    }
  }

  const path: Axial[] = []
  for (let index = bestIndex; index !== startIndex; index = cameFrom[index]!) path.push(tileAt(map, index))
  return path.reverse()
}

// Free tiles in growing rings around `center`, used to spread a group order over distinct destinations.
export const nearestPassableTiles = (map: HexMap, center: Axial, count: number, isBlocked: BlockedPredicate = () => false): Axial[] => {
  const found: Axial[] = []
  const maxRadius = map.width + map.height
  for (let radius = 0; radius <= maxRadius && found.length < count; radius++) {
    for (const tile of ring(center, radius)) {
      const index = tileIndex(map, tile)
      if (index < 0 || !isPassable(map, index) || isBlocked(index)) continue
      found.push(tile)
      if (found.length === count) break
    }
  }
  return found
}

const ring = (center: Axial, radius: number): Axial[] => {
  if (radius === 0) return [center]
  const tiles: Axial[] = []
  let q = center.q + HEX_DIRECTIONS[4]!.q * radius
  let r = center.r + HEX_DIRECTIONS[4]!.r * radius
  for (const direction of HEX_DIRECTIONS) {
    for (let step = 0; step < radius; step++) {
      tiles.push({ q, r })
      q += direction.q
      r += direction.r
    }
  }
  return tiles
}
