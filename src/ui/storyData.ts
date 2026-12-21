import type { MinimapData, SelectedUnit } from '../game/hudStore'
import type { HexMap } from '../shared/hexMap'
import type { LobbySettings, PlayerView, RoomState } from '../shared/lobby'
import type { ReplayRecord } from '../shared/replay'
import type { BuildingSnapshot, CampSnapshot, Outcome } from '../shared/snapshot'
import type { LobbyActions } from './lobbyActions'

export const sampleCamp: CampSnapshot = {
  id: 0,
  factionId: 'guardians',
  ore: 420,
  crystal: 50,
  tier: 1,
  population: 7,
  populationCap: 18,
  eliteCount: 0,
  eliminated: false,
  researchTier: 0,
  researchProgress: 0,
  abilityCooldowns: [0, 120],
}

export const sampleHq: BuildingSnapshot = {
  id: 0,
  camp: 0,
  kind: 'hq',
  tile: { q: 2, r: 2 },
  complete: true,
  buildProgress: 0,
  queue: ['worker'],
  produceProgress: 20,
  rally: null,
  hp: 1180,
  shield: 0,
}

export const sampleSelectedUnits: SelectedUnit[] = [
  { id: 1, camp: 0, kind: 'warden', hp: 96, shield: 41, stance: 'aggressive', burrowed: false },
  { id: 2, camp: 0, kind: 'warden', hp: 120, shield: 80, stance: 'aggressive', burrowed: false },
  { id: 3, camp: 0, kind: 'infantry', hp: 52, shield: 0, stance: 'aggressive', burrowed: false },
]

export const sampleOutcome: Outcome = {
  reason: 'points',
  winner: 0,
  scores: [
    { camp: 0, crystal: 640, territory: 127, kills: 31, buildings: 9, points: 5632 },
    { camp: 1, crystal: 410, territory: 127, kills: 18, buildings: 7, points: 4368 },
  ],
}

export const sampleMinimap: MinimapData = {
  dots: [
    { camp: 0, tile: { q: 6, r: 6 }, building: true },
    { camp: 0, tile: { q: 8, r: 7 }, building: false },
    { camp: 1, tile: { q: 20, r: 18 }, building: true },
    { camp: 1, tile: { q: 18, r: 16 }, building: false },
  ],
  deposits: [{ q: 12, r: 10 }],
  visible: null,
  explored: null,
  hazards: [{ tile: { q: 14, r: 12 }, radius: 4, phase: 'alert' }],
}

export const sampleMap = (size = 26): HexMap => ({
  width: size,
  height: size,
  terrains: Uint8Array.from({ length: size * size }, (_, index) => ((index * 7) % 11 === 0 ? 3 : (index * 5) % 13 === 0 ? 1 : 0)),
})

export const sampleCampColors = [0x3ddcff, 0xff6b6b]

export const sampleBarracks: BuildingSnapshot = {
  id: 2,
  camp: 0,
  kind: 'barracks',
  tile: { q: 4, r: 3 },
  complete: true,
  buildProgress: 120,
  queue: ['infantry', 'infantry', 'shooter'],
  produceProgress: 35,
  rally: { q: 8, r: 5 },
  hp: 480,
  shield: 0,
}

export const samplePlayers: PlayerView[] = [
  {
    id: 'host',
    name: 'Olivier',
    isBot: false,
    isHost: true,
    role: 'player',
    factionId: 'aerians',
    colorIndex: 0,
    ready: false,
    presence: 'connected',
    controller: 'human',
    camp: null,
    eliminated: false,
  },
  {
    id: 'player-1',
    name: 'Alice',
    isBot: false,
    isHost: false,
    role: 'player',
    factionId: 'swarm',
    colorIndex: 1,
    ready: true,
    presence: 'connected',
    controller: 'human',
    camp: null,
    eliminated: false,
  },
  {
    id: 'bot-1',
    name: 'Bot 1',
    isBot: true,
    isHost: false,
    role: 'player',
    factionId: 'guardians',
    colorIndex: 2,
    ready: true,
    presence: 'connected',
    controller: 'bot',
    camp: null,
    eliminated: false,
  },
  {
    id: 'player-2',
    name: 'Bruno',
    isBot: false,
    isHost: false,
    role: 'spectator',
    factionId: 'aerians',
    colorIndex: -1,
    ready: false,
    presence: 'connected',
    controller: 'human',
    camp: null,
    eliminated: false,
  },
]

export const sampleSettings: LobbySettings = {
  bodyId: 'cinder-moon',
  seed: 900521950,
  duration: 10,
  maxCamps: 4,
  botDifficulty: 'normal',
  botsOnly: false,
}

export const sampleRoom: RoomState = {
  phase: 'lobby',
  settings: sampleSettings,
  campCount: 0,
  players: samplePlayers,
  chat: [
    { id: 0, from: 'host', name: 'Olivier', text: 'Bienvenue !', channel: 'all' },
    { id: 1, from: 'player-1', name: 'Alice', text: 'Prête.', channel: 'all' },
  ],
  pings: [],
}

export const noopLobbyActions: LobbyActions = {
  onFaction: () => {},
  onColor: () => {},
  onReady: () => {},
  onConfigure: () => {},
  onAddBot: () => {},
  onRemoveBot: () => {},
  onStart: () => {},
}

export const sampleReplay: ReplayRecord = {
  version: 1,
  id: 'sample',
  savedAt: 1_766_000_000_000,
  seed: 42,
  bodyId: 'cinder-moon',
  duration: 10,
  camps: [
    { factionId: 'swarm', bot: null, name: 'Olivier', colorIndex: 0 },
    { factionId: 'burrowers', bot: 'normal', name: 'Bot 1', colorIndex: 1 },
  ],
  orders: [],
  endTick: 6000,
  finalHash: 1,
  winner: 0,
  reason: 'elimination',
}
