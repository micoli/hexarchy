import type { CelestialBodyDef } from '../content/celestialBodies'
import { BASE_MAP_SIZE_BY_CAMPS, MATCH_PRESETS, type MatchDuration } from '../content/matchPresets'
import { CENTRAL_CRYSTAL_AMOUNT, DEPOSIT_BASE_AMOUNT, type ResourceId } from '../content/resources'
import { RULES } from '../content/rules'
import { CAMP_CORNERS, NEAR_CRYSTAL_OFFSETS, NEAR_ORE_OFFSETS, START_RING_RATIO } from '../content/startLayout'
import { type Axial, HEX_DIRECTIONS, hexDistance } from '../shared/hex'
import { type HexMap, mapCenter, tileAt, tileIndex } from '../shared/hexMap'
import { generateMap } from './mapGenerator'
import { isPassable } from './pathfinding'
import { createRng, deriveSeed } from './rng'

const DEPOSIT_STREAM = 2
const HAZARD_STREAM = 3
const TICKS_PER_MINUTE = 600

export interface DepositPlacement {
  tile: Axial
  resource: ResourceId
  amount: number
}

export interface HazardPlan {
  id: number
  kind: string
  tile: Axial
  radius: number
  damagePerTick: number
  alertTick: number
  startTick: number
  endTick: number
}

export interface GeneratedWorld {
  map: HexMap
  starts: Axial[]
  deposits: DepositPlacement[]
  hazards: HazardPlan[]
}

export interface WorldGenConfig {
  seed: number
  body: CelestialBodyDef
  campCount: number
  duration: MatchDuration
}

export const mapSizeFor = (campCount: number, duration: MatchDuration) => {
  const base = BASE_MAP_SIZE_BY_CAMPS[campCount] ?? BASE_MAP_SIZE_BY_CAMPS[2]!
  return Math.round(base * MATCH_PRESETS[duration].mapScale)
}

const offsetBy = (origin: Axial, offset: Axial): Axial => ({ q: origin.q + offset.q, r: origin.r + offset.r })

export const generateWorld = ({ seed, body, campCount, duration }: WorldGenConfig): GeneratedWorld => {
  const preset = MATCH_PRESETS[duration]
  const size = mapSizeFor(campCount, duration)
  const probe: HexMap = { width: size, height: size, terrains: new Uint8Array(0) }
  const center = mapCenter(probe)
  const ringRadius = Math.floor(size * START_RING_RATIO)
  const corners = CAMP_CORNERS[campCount] ?? CAMP_CORNERS[2]!
  const starts = corners.map((corner) => ({
    q: center.q + HEX_DIRECTIONS[corner]!.q * ringRadius,
    r: center.r + HEX_DIRECTIONS[corner]!.r * ringRadius,
  }))

  const map = generateMap({ seed, body, width: size, height: size, clearings: starts })
  const deposits: DepositPlacement[] = []
  const taken = new Set<number>()

  const place = (tile: Axial, resource: ResourceId, amount: number) => {
    const index = tileIndex(map, tile)
    if (index < 0 || taken.has(index) || !isPassable(map, index)) return
    taken.add(index)
    deposits.push({ tile, resource, amount })
  }

  for (const start of starts) taken.add(tileIndex(map, start))

  for (const start of starts) {
    for (const offset of NEAR_ORE_OFFSETS)
      place(offsetBy(start, offset), 'ore', Math.round(DEPOSIT_BASE_AMOUNT.ore * preset.depositRichness))
    for (const offset of NEAR_CRYSTAL_OFFSETS) {
      place(offsetBy(start, offset), 'crystal', Math.round(DEPOSIT_BASE_AMOUNT.crystal * preset.depositRichness))
    }
  }

  for (let i = 0; i < RULES.centralCrystalCount; i++) {
    place(offsetBy(center, { q: HEX_DIRECTIONS[i * 2]!.q * 2, r: HEX_DIRECTIONS[i * 2]!.r * 2 }), 'crystal', CENTRAL_CRYSTAL_AMOUNT)
  }

  const rng = createRng(deriveSeed(seed, DEPOSIT_STREAM))
  const extra = campCount * RULES.extraDepositsPerCamp
  for (let attempts = 0, placed = 0; placed < extra && attempts < 500; attempts++) {
    const tile = tileAt(map, rng.int(map.terrains.length))
    if (starts.some((start) => hexDistance(start, tile) < RULES.extraDepositMinStartDistance)) continue
    const before = deposits.length
    place(tile, 'ore', Math.round(DEPOSIT_BASE_AMOUNT.ore * preset.depositRichness))
    if (deposits.length > before) placed += 1
  }

  return { map, starts, deposits, hazards: planHazards(seed, body, map, starts, duration) }
}

// Every Danger environnemental of the match is drawn from the Seed up front, so all peers announce the same ones.
const planHazards = (seed: number, body: CelestialBodyDef, map: HexMap, starts: Axial[], duration: MatchDuration): HazardPlan[] => {
  const { hazard } = body
  const rng = createRng(deriveSeed(seed, HAZARD_STREAM))
  const endOfMatch = duration * TICKS_PER_MINUTE
  const plans: HazardPlan[] = []
  for (let alertTick = hazard.firstAlertTick; alertTick < endOfMatch; alertTick += hazard.periodTicks) {
    let tile = tileAt(map, rng.int(map.terrains.length))
    for (let attempts = 0; attempts < 200; attempts++) {
      const candidate = tileAt(map, rng.int(map.terrains.length))
      const free = starts.every((start) => hexDistance(start, candidate) >= RULES.hazardMinStartDistance)
      if (free && isPassable(map, tileIndex(map, candidate))) {
        tile = candidate
        break
      }
    }
    const startTick = alertTick + hazard.alertTicks
    plans.push({
      id: plans.length,
      kind: hazard.id,
      tile,
      radius: hazard.radius,
      damagePerTick: hazard.damagePerTick,
      alertTick,
      startTick,
      endTick: startTick + hazard.activeTicks,
    })
  }
  return plans
}
