import type { Voice } from './synth'

export type SoundId = 'shot' | 'explosion' | 'alert' | 'build' | 'produced' | 'ability'

export const SOUND_IDS: readonly SoundId[] = ['shot', 'explosion', 'alert', 'build', 'produced', 'ability']

// Recipes of the minimal sound set; see docs/SOUNDS.md.
export const SOUND_VOICES: Record<SoundId, readonly Voice[]> = {
  shot: [
    { from: 1400, to: 300, seconds: 0.09, wave: 'square', gain: 0.25, attack: 0.02 },
    { from: 0, to: 0, seconds: 0.05, wave: 'noise', gain: 0.2, attack: 0.01 },
  ],
  explosion: [
    { from: 0, to: 0, seconds: 0.5, wave: 'noise', gain: 0.7, attack: 0.02 },
    { from: 120, to: 35, seconds: 0.5, wave: 'sine', gain: 0.6, attack: 0.02 },
  ],
  alert: [
    { from: 880, to: 880, seconds: 0.16, wave: 'square', gain: 0.25, attack: 0.05 },
    { from: 660, to: 660, seconds: 0.32, wave: 'square', gain: 0.2, attack: 0.5 },
  ],
  build: [
    { from: 300, to: 520, seconds: 0.22, wave: 'sine', gain: 0.4, attack: 0.1 },
    { from: 0, to: 0, seconds: 0.06, wave: 'noise', gain: 0.25, attack: 0.01 },
  ],
  produced: [
    { from: 660, to: 990, seconds: 0.2, wave: 'sine', gain: 0.35, attack: 0.05 },
    { from: 990, to: 1320, seconds: 0.28, wave: 'sine', gain: 0.25, attack: 0.3 },
  ],
  ability: [
    { from: 200, to: 1200, seconds: 0.45, wave: 'sine', gain: 0.4, attack: 0.3 },
    { from: 400, to: 2400, seconds: 0.45, wave: 'sine', gain: 0.15, attack: 0.3 },
  ],
}
