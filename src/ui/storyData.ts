import type { LobbySettings, PlayerView, RoomState } from '../shared/lobby'
import type { BuildingSnapshot, CampSnapshot } from '../shared/snapshot'
import type { LobbyActions } from './lobbyActions'

export const sampleCamp: CampSnapshot = { id: 0, ore: 420, crystal: 50, tier: 1, population: 7, populationCap: 18 }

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

export const sampleSettings: LobbySettings = { bodyId: 'cinder-moon', seed: 900521950, duration: 10, maxCamps: 4, botDifficulty: 'normal' }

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
