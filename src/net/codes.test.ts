import { describe, expect, it } from 'vitest'
import { generateGameCode, inviteLink, isGameCode, parseJoinInput, resumeLink } from './codes'

describe('game codes and links', () => {
  it('generates readable codes', () => {
    const code = generateGameCode(() => 0.5)
    expect(isGameCode(code)).toBe(true)
  })

  it('reads a code, an invitation link and a Lien de reprise', () => {
    const base = 'https://example.org/hexarchy/'
    expect(parseJoinInput(' abcde ')).toEqual({ code: 'ABCDE', resumeToken: null })
    expect(parseJoinInput(inviteLink(base, 'ABCDE'))).toEqual({ code: 'ABCDE', resumeToken: null })
    expect(parseJoinInput(resumeLink(base, 'ABCDE', 'tok-1'))).toEqual({ code: 'ABCDE', resumeToken: 'tok-1' })
  })

  it('rejects anything else', () => {
    expect(parseJoinInput('hello world')).toBeNull()
    expect(parseJoinInput('https://example.org/?join=nope')).toBeNull()
  })
})
