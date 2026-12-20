import type { LobbySettings } from '../shared/lobby'

export interface LobbyActions {
  onFaction(playerId: string, factionId: string): void
  onColor(playerId: string, colorIndex: number): void
  onReady(ready: boolean): void
  onConfigure(changes: Partial<LobbySettings>): void
  onAddBot(): void
  onRemoveBot(playerId: string): void
  onStart(): void
}
