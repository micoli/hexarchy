import { useI18n } from '../i18n/language'
import type { PlayerView } from '../shared/lobby'
import { LobbyPlayerRow } from './LobbyPlayerRow'
import type { LobbyActions } from './lobbyActions'

interface LobbyPlayersTabProps {
  players: PlayerView[]
  selfId: string
  maxCamps: number
  botsOnly?: boolean
  actions: LobbyActions
}

export const LobbyPlayersTab = ({ players, selfId, maxCamps, botsOnly = false, actions }: LobbyPlayersTabProps) => {
  const { t } = useI18n()
  const viewerIsHost = players.find((player) => player.id === selfId)?.isHost ?? false
  const seated = players.filter((player) => player.role === 'player')
  const spectators = players.filter((player) => player.role === 'spectator')
  const takenColors = seated.map((player) => player.colorIndex)
  const full = (botsOnly ? seated.filter((player) => player.isBot) : seated).length >= maxCamps
  return (
    <div>
      <ul className="player-list">
        {seated.map((player) => (
          <LobbyPlayerRow
            key={player.id}
            player={player}
            isSelf={player.id === selfId}
            viewerIsHost={viewerIsHost}
            takenColors={takenColors}
            actions={actions}
          />
        ))}
      </ul>
      {viewerIsHost && (
        <button className="chip" disabled={full} onClick={actions.onAddBot}>
          {full ? t.lobby.players.full : t.lobby.players.addBot}
        </button>
      )}
      {spectators.length > 0 && (
        <p className="hint">
          {t.lobby.players.spectatorsTitle} : {spectators.map((player) => player.name).join(', ')}
        </p>
      )}
    </div>
  )
}
