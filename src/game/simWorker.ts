import { MATCH_PRESETS } from '../content/matchPresets'
import { TICK_DURATION_MS } from '../shared/constants'
import type { SimFrame } from '../shared/simDriver'
import { replayOrders } from '../sim/replay'
import { createSimulation, type Simulation } from '../sim/simulation'
import type { FromWorker, ToWorker } from './messages'

interface WorkerScope {
  postMessage(message: FromWorker): void
  addEventListener(type: 'message', listener: (event: MessageEvent<ToWorker>) => void): void
}

const scope = self as unknown as WorkerScope
const MAX_CATCH_UP_TICKS = 5
const POLL_MS = 20

let simulation: Simulation | null = null
let reportedOrders = 0

const postFrame = (sim: Simulation, events: SimFrame['events']) => {
  const applied = sim.orderLog.slice(reportedOrders)
  reportedOrders = sim.orderLog.length
  scope.postMessage({ type: 'frame', frame: { snapshot: sim.snapshot(), events, applied }, hash: sim.hash() })
}

const startTicker = (sim: Simulation) => {
  let last = performance.now()
  let accumulator = 0
  setInterval(() => {
    const now = performance.now()
    accumulator += now - last
    last = now
    let stepped = 0
    const events: SimFrame['events'] = []
    while (accumulator >= TICK_DURATION_MS && stepped < MAX_CATCH_UP_TICKS) {
      sim.step()
      events.push(...sim.drainEvents())
      accumulator -= TICK_DURATION_MS
      stepped += 1
    }
    if (stepped === MAX_CATCH_UP_TICKS) accumulator = 0
    if (stepped > 0) postFrame(sim, events)
  }, POLL_MS)
}

scope.addEventListener('message', ({ data }) => {
  if (data.type === 'order') {
    simulation?.enqueue(data.order, data.camp)
    return
  }
  if (simulation) return
  const { world, camps, duration, replay } = data.start
  simulation = createSimulation({ world, camps, preset: MATCH_PRESETS[duration] })
  replayOrders(simulation, replay.orders, replay.untilTick)
  simulation.drainEvents()
  reportedOrders = simulation.orderLog.length
  postFrame(simulation, [])
  startTicker(simulation)
})
