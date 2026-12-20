import { COMBAT_RULES } from '../content/combat'
import { tileIndex } from '../shared/hexMap'
import { assignGoal } from './movement'
import type { UnitState, World } from './world'

// Moves a unit between the ground and the Couche souterraine; false when the other layer is held at its Case.
export const setBurrowed = (world: World, unit: UnitState, burrowed: boolean) => {
  if (unit.burrowed === burrowed) return true
  const from = burrowed ? world.reserved : world.undergroundReserved
  const to = burrowed ? world.undergroundReserved : world.reserved
  const held = [unit.tile, unit.next].filter((tile) => tile !== null).map((tile) => tileIndex(world.map, tile))
  const blocked = (index: number) => (to.has(index) && to.get(index) !== unit.id) || (!burrowed && world.obstacles.has(index))
  if (held.some(blocked)) return false
  for (const index of held) {
    if (from.get(index) !== unit.id) continue
    from.delete(index)
    to.set(index, unit.id)
  }
  unit.burrowed = burrowed
  unit.ambushUntil = burrowed ? 0 : world.tick + COMBAT_RULES.ambushWindowTicks
  if (burrowed) {
    unit.target = null
    unit.order = { kind: 'none' }
  }
  if (unit.goal) assignGoal(world, unit, unit.goal)
  return true
}
