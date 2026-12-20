import { BUILDINGS } from '../content/buildings'
import { SCORE_WEIGHTS } from '../content/combat'
import { hexDistance } from '../shared/hex'
import { tileAt } from '../shared/hexMap'
import type { Outcome, ScoreLine } from '../shared/snapshot'
import { removeBuilding, removeUnit } from './combat'
import type { World } from './world'

const producesUnits = (kind: keyof typeof BUILDINGS) => BUILDINGS[kind].produces.length > 0

const hasProduction = (world: World, camp: number) =>
  world.buildings.some(
    (building) => building.camp === camp && producesUnits(building.kind) && (building.complete || building.kind === 'hq'),
  )

// A Camp falls once its QG is gone and nothing can produce units any more; whatever it still owns is lost with it.
export const updateEliminations = (world: World) => {
  for (const camp of world.camps) {
    if (camp.eliminated || hasProduction(world, camp.id)) continue
    camp.eliminated = true
    camp.bot = null
    camp.research = null
    for (const unit of world.units.filter((candidate) => candidate.camp === camp.id)) removeUnit(world, unit)
    for (const building of world.buildings.filter((candidate) => candidate.camp === camp.id)) removeBuilding(world, building)
  }
}

const territoryOf = (world: World, camp: number) => {
  const owned = new Set<number>()
  const builtBy = world.buildings.filter((building) => building.camp === camp && building.complete)
  if (builtBy.length === 0) return 0
  for (let index = 0; index < world.map.terrains.length; index++) {
    const tile = tileAt(world.map, index)
    if (builtBy.some((building) => hexDistance(building.tile, tile) <= BUILDINGS[building.kind].influenceRadius)) owned.add(index)
  }
  return owned.size
}

export const computeScores = (world: World): ScoreLine[] => {
  const lines = world.camps.map((camp) => ({
    camp: camp.id,
    crystal: camp.crystalMined,
    territory: territoryOf(world, camp.id),
    kills: camp.kills,
    buildings: world.buildings.filter((building) => building.camp === camp.id && building.complete).length,
    points: 0,
  }))
  const total = (pick: (line: ScoreLine) => number) => lines.reduce((sum, line) => sum + pick(line), 0)
  const totals = {
    crystal: total((line) => line.crystal),
    territory: total((line) => line.territory),
    kills: total((line) => line.kills),
    buildings: total((line) => line.buildings),
  }
  for (const line of lines) {
    line.points = (Object.keys(SCORE_WEIGHTS) as (keyof typeof SCORE_WEIGHTS)[]).reduce(
      (sum, key) => sum + (totals[key] === 0 ? 0 : Math.floor((SCORE_WEIGHTS[key] * line[key] * 100) / totals[key])),
      0,
    )
  }
  return lines
}

export const checkOutcome = (world: World): Outcome | null => {
  const alive = world.camps.filter((camp) => !camp.eliminated)
  if (alive.length <= 1 && world.camps.length > 1) {
    return { reason: 'elimination', winner: alive[0]?.id ?? null, scores: computeScores(world) }
  }
  if (world.tick < world.endTick) return null
  const scores = computeScores(world)
  const contenders = scores.filter((line) => !world.camps[line.camp]!.eliminated)
  const best = Math.max(...contenders.map((line) => line.points))
  const leaders = contenders.filter((line) => line.points === best)
  return { reason: 'points', winner: leaders.length === 1 ? leaders[0]!.camp : null, scores }
}
