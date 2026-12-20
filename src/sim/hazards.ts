import { hexDistance } from '../shared/hex'
import type { HazardSnapshot } from '../shared/snapshot'
import type { World } from './world'

const ENVIRONMENT = -1

export const applyHazards = (world: World) => {
  for (const plan of world.hazards) {
    if (world.tick < plan.startTick || world.tick >= plan.endTick) continue
    for (const entity of [...world.units, ...world.buildings]) {
      if ('burrowed' in entity && entity.burrowed) continue
      if (hexDistance(entity.tile, plan.tile) > plan.radius) continue
      entity.hp -= plan.damagePerTick
      entity.lastHitBy = ENVIRONMENT
    }
  }
}

export const hazardSnapshots = (world: World): HazardSnapshot[] =>
  world.hazards
    .filter((plan) => world.tick >= plan.alertTick && world.tick < plan.endTick)
    .map((plan) => {
      const active = world.tick >= plan.startTick
      return {
        id: plan.id,
        kind: plan.kind,
        tile: plan.tile,
        radius: plan.radius,
        phase: active ? 'active' : 'alert',
        ticksLeft: (active ? plan.endTick : plan.startTick) - world.tick,
      }
    })
