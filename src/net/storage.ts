import { guardedSavedGames, indexedDbSavedGames } from '@micoli/p2p-game'
import { generateToken } from './codes'
import type { GameProtocol } from './protocol'

export const savedGames = guardedSavedGames(indexedDbSavedGames<GameProtocol>('hexarchy'))

const TOKEN_PREFIX = 'hexarchy.token.'
const LAST_HOSTED_KEY = 'hexarchy.lastHostedCode'
const NAME_KEY = 'hexarchy.playerName'

const read = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

const readTab = (key: string) => {
  try {
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}

const writeTab = (key: string, value: string) => {
  try {
    sessionStorage.setItem(key, value)
  } catch {
    // Without storage the identity only lasts for this visit.
  }
}

const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Without storage the identity only lasts for this visit.
  }
}

// The place token lives in the tab (it survives a reload), so two tabs of one browser are two players unless a Lien de reprise says otherwise.
export const tokenFor = (code: string, preferred: string | null = null) => {
  const token = preferred ?? readTab(TOKEN_PREFIX + code) ?? generateToken()
  writeTab(TOKEN_PREFIX + code, token)
  return token
}

export const lastHostedCode = () => read(LAST_HOSTED_KEY)
export const rememberHostedCode = (code: string) => write(LAST_HOSTED_KEY, code)

export const loadPlayerName = () => read(NAME_KEY) ?? ''
export const savePlayerName = (name: string) => write(NAME_KEY, name)

const ACTIVE_KEY = 'hexarchy.activeGame'

export interface ActiveGame {
  code: string
  name: string
}

// A reload of the tab puts a guest straight back in their game, with the same token.
export const rememberActiveGame = (game: ActiveGame) => writeTab(ACTIVE_KEY, JSON.stringify(game))

export const clearActiveGame = () => {
  try {
    sessionStorage.removeItem(ACTIVE_KEY)
  } catch {
    // Nothing to clear without storage.
  }
}

export const loadActiveGame = (): ActiveGame | null => {
  try {
    return JSON.parse(readTab(ACTIVE_KEY) ?? 'null')
  } catch {
    return null
  }
}
