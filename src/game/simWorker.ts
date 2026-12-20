import { findCelestialBody } from '../content/celestialBodies'
import { MATCH_PRESETS } from '../content/matchPresets'
import { TICK_DURATION_MS } from '../shared/constants'
import type { SimEvent } from '../shared/orders'
import { createSimulation, type Simulation } from '../sim/simulation'
import { generateWorld } from '../sim/worldGenerator'
import type { FromWorker, ToWorker } from './messages'

interface WorkerScope {
  postMessage(message: FromWorker): void
  addEventListener(type: 'message', listener: (event: MessageEvent<ToWorker>) => void): void
}

const scope = self as unknown as WorkerScope
const MAX_CATCH_UP_TICKS = 5
const POLL_MS = 20

let simulation: Simulation | null = null

const postSnapshot = (sim: Simulation, events: SimEvent[]) =>
  scope.postMessage({ type: 'snapshot', snapshot: sim.snapshot(), hash: sim.hash(), events })

const startTicker = (sim: Simulation) => {
  let last = performance.now()
  let accumulator = 0
  setInterval(() => {
    const now = performance.now()
    accumulator += now - last
    last = now
    let stepped = 0
    const events: SimEvent[] = []
    while (accumulator >= TICK_DURATION_MS && stepped < MAX_CATCH_UP_TICKS) {
      sim.step()
      events.push(...sim.drainEvents())
      accumulator -= TICK_DURATION_MS
      stepped += 1
    }
    if (stepped === MAX_CATCH_UP_TICKS) accumulator = 0
    if (stepped > 0) postSnapshot(sim, events)
  }, POLL_MS)
}

scope.addEventListener('message', ({ data }) => {
  if (data.type === 'order') {
    simulation?.enqueue(data.order)
    return
  }
  if (simulation) return
  const { seed, bodyId, duration, campCount } = data.config
  const world = generateWorld({ seed, body: findCelestialBody(bodyId), campCount, duration })
  simulation = createSimulation({ world, preset: MATCH_PRESETS[duration] })
  scope.postMessage({ type: 'ready', map: world.map })
  postSnapshot(simulation, [])
  startTicker(simulation)
})
