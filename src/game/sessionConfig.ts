import { DEFAULT_BODY_ID } from '../content/celestialBodies'
import { DEFAULT_DURATION, isMatchDuration, MAX_CAMPS, MIN_CAMPS } from '../content/matchPresets'
import type { WorldConfig } from './messages'

export const LOCAL_CAMP = 0

const readInteger = (params: URLSearchParams, key: string) => {
  const value = Number(params.get(key))
  return params.has(key) && Number.isInteger(value) ? value : null
}

export const resolveWorldConfig = (): WorldConfig => {
  const params = new URLSearchParams(window.location.search)
  const requestedSeed = readInteger(params, 'seed')
  const seed = requestedSeed === null ? Math.floor(Math.random() * 2 ** 32) : requestedSeed >>> 0
  if (requestedSeed === null) {
    params.set('seed', String(seed))
    window.history.replaceState(null, '', `?${params}`)
  }
  const duration = readInteger(params, 'duration')
  const camps = readInteger(params, 'camps')
  return {
    seed,
    bodyId: params.get('body') ?? DEFAULT_BODY_ID,
    duration: duration !== null && isMatchDuration(duration) ? duration : DEFAULT_DURATION,
    campCount: camps !== null && camps >= MIN_CAMPS && camps <= MAX_CAMPS ? camps : MIN_CAMPS,
  }
}
