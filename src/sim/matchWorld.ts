import { findCelestialBody } from '../content/celestialBodies'
import type { MatchDuration } from '../content/matchPresets'
import { type GeneratedWorld, generateWorld } from './worldGenerator'

export interface MatchWorldSettings {
  seed: number
  bodyId: string
  duration: MatchDuration
}

// Every peer derives the same map from the same settings, so only the settings travel over the network.
export const generateMatchWorld = ({ seed, bodyId, duration }: MatchWorldSettings, campCount: number): GeneratedWorld =>
  generateWorld({ seed, body: findCelestialBody(bodyId), campCount, duration })
