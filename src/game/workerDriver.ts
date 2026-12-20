import type { SimDriverFactory } from '../shared/simDriver'
import type { FromWorker, ToWorker } from './messages'

export const createWorkerDriver: SimDriverFactory = (onFrame) => {
  const worker = new Worker(new URL('./simWorker.ts', import.meta.url), { type: 'module' })
  const send = (message: ToWorker) => worker.postMessage(message)
  worker.addEventListener('message', ({ data }: MessageEvent<FromWorker>) => onFrame(data.frame))
  return {
    start: (start) => send({ type: 'start', start }),
    enqueue: (order, camp) => send({ type: 'order', order, camp }),
    dispose: () => worker.terminate(),
  }
}
