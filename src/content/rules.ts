export const RULES = {
  productionQueueSize: 5,
  populationHardCap: 100,
  mineTicks: 15,
  retryTicks: 5,
  spawnSearchRadius: 2,
  nearDepositsPerCamp: 4,
  centralCrystalCount: 3,
  extraDepositsPerCamp: 2,
  extraDepositMinStartDistance: 7,
  eliteCap: 3,
  hazardMinStartDistance: 8,
  // Bounds the A* searches of one Tick so that a whole army ordered at once cannot blow the Tick budget; the rest wait their turn.
  pathSearchesPerTick: 8,
}
