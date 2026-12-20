import type { HexMap } from '../shared/hexMap'
import type { Order, SimEvent } from '../shared/orders'
import type { Snapshot } from '../shared/snapshot'
import type { FromWorker, ToWorker, WorldConfig } from './messages'

export interface SimClientHandlers {
  onReady(map: HexMap): void
  onSnapshot(snapshot: Snapshot, events: SimEvent[], receivedAt: number): void
}

export interface SimClient {
  sendOrder(order: Order): void
  dispose(): void
}

export const createSimClient = (config: WorldConfig, handlers: SimClientHandlers): SimClient => {
  const worker = new Worker(new URL('./simWorker.ts', import.meta.url), { type: 'module' })
  const send = (message: ToWorker) => worker.postMessage(message)
  worker.addEventListener('message', ({ data }: MessageEvent<FromWorker>) => {
    if (data.type === 'ready') handlers.onReady(data.map)
    else handlers.onSnapshot(data.snapshot, data.events, performance.now())
  })
  send({ type: 'start', config })
  return {
    sendOrder: (order) => send({ type: 'order', order }),
    dispose: () => worker.terminate(),
  }
}
