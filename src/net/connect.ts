import { createTrysteroTransport, loadSavedGame } from '@micoli/p2p-game'
import { createWorkerDriver } from '../game/workerDriver'
import type { ReplayRecord } from '../shared/replay'
import type { SimDriverFactory } from '../shared/simDriver'
import { generateGameCode, generateToken } from './codes'
import { GuestSession } from './guestSession'
import { HOST_ID, HostMatch } from './hostMatch'
import { HostSession } from './hostSession'
import type { GameProtocol } from './protocol'
import { replays } from './replayStore'
import type { NetSession, SavedGame, SavedGameStore, Transport } from './session'
import { lastHostedCode, rememberActiveGame, rememberHostedCode, savedGames, tokenFor } from './storage'

const APP_ID = 'hexarchy'

export interface Connection {
  session: NetSession
  code: string
  // The Lien de reprise token of the local Joueur, kept on this device and shareable to play from another.
  token: string
}

export interface NetEnvironment {
  openTransport: (code: string) => Transport
  createDriver: SimDriverFactory
  schedule: (intervalMs: number, tick: () => void) => () => void
  now: () => number
  randomSeed: () => number
  store: SavedGameStore
  saveReplay?: (record: ReplayRecord) => void
}

// A Worker timer keeps firing when the Hôte tab is in the background, unlike a main thread interval.
const workerSchedule = (intervalMs: number, tick: () => void) => {
  const source = `setInterval(() => postMessage(0), ${intervalMs})`
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
  const worker = new Worker(url)
  worker.onmessage = tick
  return () => {
    worker.terminate()
    URL.revokeObjectURL(url)
  }
}

export const browserEnvironment = (): NetEnvironment => ({
  openTransport: (code) => createTrysteroTransport<GameProtocol>(APP_ID, code),
  createDriver: createWorkerDriver,
  schedule: workerSchedule,
  now: () => Date.now(),
  randomSeed: () => Math.floor(Math.random() * 2 ** 32),
  store: savedGames,
  saveReplay: (record) => void replays.save(record),
})

const hostWith = (env: NetEnvironment, code: string, match: HostMatch, hostToken: string, resumed?: SavedGame): Connection => {
  const session = new HostSession(
    env.openTransport(code),
    { hostToken, seats: resumed?.replica.seats, joined: resumed?.replica.joined },
    {
      match,
      schedule: env.schedule,
      now: env.now,
      persist: ({ save, seats, joined }) =>
        void env.store.save(code, { replica: { epoch: 0, game: save, seats, joined }, selfId: HOST_ID, savedAt: env.now() }),
    },
  )
  rememberHostedCode(code)
  return { session, code, token: hostToken }
}

export const hostGame = (name: string, env: NetEnvironment = browserEnvironment()): Connection => {
  const code = generateGameCode()
  const match = HostMatch.create(
    { createDriver: env.createDriver, now: env.now, randomSeed: env.randomSeed, onReplay: env.saveReplay },
    name,
  )
  return hostWith(env, code, match, generateToken())
}

export const resumeGame = (code: string, saved: SavedGame, env: NetEnvironment = browserEnvironment()): Connection => {
  const match = HostMatch.restore(
    { createDriver: env.createDriver, now: env.now, randomSeed: env.randomSeed, onReplay: env.saveReplay },
    saved.replica.game,
  )
  const hostToken = saved.replica.seats.find(([, seat]) => seat.id === HOST_ID)?.[0] ?? generateToken()
  return hostWith(env, code, match, hostToken, saved)
}

export const joinGame = (
  code: string,
  name: string,
  resumeToken: string | null,
  env: NetEnvironment = browserEnvironment(),
): Connection => {
  const token = tokenFor(code, resumeToken)
  rememberActiveGame({ code, name })
  return { session: new GuestSession(env.openTransport(code), { name, token }, env.now, env.saveReplay), code, token }
}

export const findResumableGame = async (env: NetEnvironment = browserEnvironment()) => {
  const code = lastHostedCode()
  if (!code) return null
  const saved = await loadSavedGame(env.store, code, env.now())
  return saved ? { code, saved } : null
}
