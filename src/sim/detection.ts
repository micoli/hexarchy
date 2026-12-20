import { BUILDINGS } from '../content/buildings'
import { COMBAT_RULES } from '../content/combat'
import { UNITS } from '../content/units'
import { hexDistance } from '../shared/hex'
import { isIllusion, type UnitState, type World } from './world'

// A buried unit shows up for a Camp that has anything beside it, or a detector within the detector's range.
export const isDetectedBy = (world: World, unit: UnitState, camp: number) => {
  for (const other of world.units) {
    if (other.camp !== camp || isIllusion(other)) continue
    const range = Math.max(UNITS[other.kind].detect, COMBAT_RULES.burrowProximity)
    if (hexDistance(other.tile, unit.tile) <= range) return true
  }
  for (const building of world.buildings) {
    if (building.camp !== camp || !building.complete) continue
    const range = Math.max(BUILDINGS[building.kind].detect, COMBAT_RULES.burrowProximity)
    if (hexDistance(building.tile, unit.tile) <= range) return true
  }
  return false
}

// Proximity alone does not unmask an Illusion, only a detector does.
export const isUnmaskedBy = (world: World, illusion: UnitState) => {
  for (const other of world.units) {
    if (other.camp === illusion.camp || isIllusion(other) || world.camps[other.camp]!.eliminated) continue
    const range = UNITS[other.kind].detect
    if (range > 0 && hexDistance(other.tile, illusion.tile) <= range) return true
  }
  for (const building of world.buildings) {
    if (building.camp === illusion.camp || !building.complete || world.camps[building.camp]!.eliminated) continue
    const range = BUILDINGS[building.kind].detect
    if (range > 0 && hexDistance(building.tile, illusion.tile) <= range) return true
  }
  return false
}
