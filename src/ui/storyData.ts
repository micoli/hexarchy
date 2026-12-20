import type { BuildingSnapshot, CampSnapshot } from '../shared/snapshot'

export const sampleCamp: CampSnapshot = { id: 0, ore: 420, crystal: 50, tier: 1, population: 7, populationCap: 18 }

export const sampleBarracks: BuildingSnapshot = {
  id: 2,
  camp: 0,
  kind: 'barracks',
  tile: { q: 4, r: 3 },
  complete: true,
  buildProgress: 120,
  queue: ['infantry', 'infantry', 'shooter'],
  produceProgress: 35,
  rally: { q: 8, r: 5 },
}
