import { GAME_CODE_ALPHABET, GAME_CODE_LENGTH } from '../content/netRules'

export const generateGameCode = (random: () => number = Math.random) =>
  Array.from({ length: GAME_CODE_LENGTH }, () => GAME_CODE_ALPHABET[Math.floor(random() * GAME_CODE_ALPHABET.length)]).join('')

export const generateToken = () => crypto.randomUUID()

export const isGameCode = (value: string) =>
  value.length === GAME_CODE_LENGTH && [...value].every((character) => GAME_CODE_ALPHABET.includes(character))

export interface JoinTarget {
  code: string
  resumeToken: string | null
}

// Accepts a bare code, an invitation link or a Lien de reprise, the three ways a game is shared.
export const parseJoinInput = (input: string): JoinTarget | null => {
  const text = input.trim()
  const bare = text.toUpperCase()
  if (isGameCode(bare)) return { code: bare, resumeToken: null }
  try {
    const params = new URL(text).searchParams
    const code = params.get('join')?.toUpperCase() ?? ''
    return isGameCode(code) ? { code, resumeToken: params.get('resume') } : null
  } catch {
    return null
  }
}

const linkTo = (base: string, params: Record<string, string>) => {
  const url = new URL(base)
  url.search = new URLSearchParams(params).toString()
  url.hash = ''
  return url.toString()
}

export const inviteLink = (base: string, code: string) => linkTo(base, { join: code })

export const resumeLink = (base: string, code: string, token: string) => linkTo(base, { join: code, resume: token })
