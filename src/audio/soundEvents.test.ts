import { describe, expect, it } from 'vitest'
import type { Snapshot } from '../shared/snapshot'
import { INITIAL_SNAPSHOT } from '../shared/snapshot'
import { soundEventsBetween } from './soundEvents'
import { SOUND_IDS, SOUND_VOICES } from './sounds'
import { encodeWav, renderPcm } from './synth'

const frame = (changes: Partial<Snapshot>): Snapshot => ({ ...INITIAL_SNAPSHOT, ...changes })
const unit = (id: number, camp: number) => ({
  id,
  camp,
  kind: 'infantry' as const,
  tile: { q: 1, r: 1 },
  next: null,
  progress: 0,
  duration: 0,
  carried: 0,
  hp: 80,
  shield: 0,
  stance: 'aggressive' as const,
  burrowed: false,
  constructing: false,
  workTile: null,
  illusion: false,
  detectedBy: [],
})

describe('sound events', () => {
  const before = frame({ tick: 1 })

  it('is silent when nothing happened, or when time did not move', () => {
    expect(soundEventsBetween(before, frame({ tick: 2 }), 0)).toEqual([])
    expect(
      soundEventsBetween(
        before,
        frame({ tick: 1, shots: [{ shooter: 1, camp: 1, from: { q: 0, r: 0 }, to: { q: 1, r: 0 }, indirect: false }] }),
        0,
      ),
    ).toEqual([])
    expect(soundEventsBetween(null, frame({ tick: 2 }), 0)).toEqual([])
  })

  it('plays a shot, and an explosion for artillery shells', () => {
    const shot = { shooter: 1, camp: 1, from: { q: 0, r: 0 }, to: { q: 1, r: 0 } }
    expect(soundEventsBetween(before, frame({ tick: 2, shots: [{ ...shot, indirect: false }] }), 0)).toEqual(['shot'])
    expect(soundEventsBetween(before, frame({ tick: 2, shots: [{ ...shot, indirect: true }] }), 0)).toEqual(['shot', 'explosion'])
  })

  it('plays production for an own new unit only', () => {
    expect(soundEventsBetween(before, frame({ tick: 2, units: [unit(1, 0)] }), 0)).toEqual(['produced'])
    expect(soundEventsBetween(before, frame({ tick: 2, units: [unit(1, 1)] }), 0)).toEqual([])
  })

  it('plays the ability sound for a blast of the own Camp, not production', () => {
    const blasts = [{ camp: 0, tile: { q: 1, r: 1 }, radius: 1, kind: 'spawn' as const }]
    expect(soundEventsBetween(before, frame({ tick: 2, units: [unit(1, 0)], blasts }), 0)).toEqual(['ability'])
  })
})

describe('synthesised effects', () => {
  it.each(SOUND_IDS)('%s renders to a valid, audible WAV', (id) => {
    const pcm = renderPcm(SOUND_VOICES[id])
    const wav = encodeWav(pcm)
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe('RIFF')
    expect(wav.length).toBe(44 + pcm.length * 2)
    expect(pcm.some((value) => Math.abs(value) > 1000)).toBe(true)
    expect(renderPcm(SOUND_VOICES[id])).toEqual(pcm)
  })
})
