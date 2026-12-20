export const AWAY_TO_BOT_MS = 60_000
export const PING_LIFETIME_MS = 5_000
export const CHAT_HISTORY = 50
export const CHAT_MAX_LENGTH = 200
export const NAME_MAX_LENGTH = 20
export const RECENT_EVENT_TICKS = 20
export const MAX_PINGS = 10
export const BOT_DIFFICULTIES = ['easy', 'normal', 'hard'] as const
export type BotDifficulty = (typeof BOT_DIFFICULTIES)[number]
export const DEFAULT_BOT_DIFFICULTY: BotDifficulty = 'normal'
export const GAME_CODE_LENGTH = 5
// No 0/O or 1/I, which are easy to misread when a code is read out loud.
export const GAME_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
