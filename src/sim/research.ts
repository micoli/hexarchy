import { MAX_TIER, RESEARCH } from '../content/tech'
import { reject, type World } from './world'

export const applyResearch = (world: World, campId: number) => {
  const camp = world.camps[campId]!
  if (camp.research) return reject(world, 'research-busy')
  const target = camp.tier + 1
  if (target > MAX_TIER) return reject(world, 'max-tier')
  if (!world.buildings.some((building) => building.camp === campId && building.kind === 'hq')) return reject(world, 'invalid')
  const cost = RESEARCH[target as 2 | 3]
  if (camp.ore < cost.ore || camp.crystal < cost.crystal) return reject(world, 'insufficient-resources')
  camp.ore -= cost.ore
  camp.crystal -= cost.crystal
  camp.research = { tier: target, progress: 0 }
}

export const updateResearch = (world: World) => {
  for (const camp of world.camps) {
    if (!camp.research || camp.eliminated) continue
    camp.research.progress += 1
    if (camp.research.progress < RESEARCH[camp.research.tier as 2 | 3].ticks) continue
    camp.tier = camp.research.tier
    camp.research = null
  }
}
