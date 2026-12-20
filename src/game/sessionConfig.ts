import { DEFAULT_BODY_ID } from '../content/celestialBodies'
import type { WorldConfig } from './messages'

const MAP_SIZE = 40
const UNIT_COUNT = 6

export const resolveWorldConfig = (): WorldConfig => {
  const params = new URLSearchParams(window.location.search)
  const requested = Number(params.get('seed'))
  const seed = params.has('seed') && Number.isInteger(requested) ? requested >>> 0 : Math.floor(Math.random() * 2 ** 32)
  if (!params.has('seed')) {
    params.set('seed', String(seed))
    window.history.replaceState(null, '', `?${params}`)
  }
  return { seed, bodyId: params.get('body') ?? DEFAULT_BODY_ID, width: MAP_SIZE, height: MAP_SIZE, unitCount: UNIT_COUNT }
}
