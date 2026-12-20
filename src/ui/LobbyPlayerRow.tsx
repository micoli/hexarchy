import { useI18n } from '../i18n/language'
import type { PlayerView } from '../shared/lobby'
import { ColorSwatches } from './ColorSwatches'
import { FactionSelect } from './FactionSelect'
import type { LobbyActions } from './lobbyActions'

interface LobbyPlayerRowProps {
  player: PlayerView
  isSelf: boolean
  viewerIsHost: boolean
  takenColors: readonly number[]
  actions: LobbyActions
}

export const LobbyPlayerRow = ({ player, isSelf, viewerIsHost, takenColors, actions }: LobbyPlayerRowProps) => {
  const { t } = useI18n()
  const editable = isSelf || (viewerIsHost && player.isBot)
  const status = player.presence === 'away' ? t.lobby.players.away : player.ready ? t.lobby.players.ready : t.lobby.players.notReady
  return (
    <li className={isSelf ? 'player-row self' : 'player-row'}>
      <span className="name">
        {player.name}
        {isSelf && <span className="tag"> {t.lobby.players.you}</span>}
        {player.isHost && <span className="tag"> {t.lobby.players.host}</span>}
      </span>
      <FactionSelect
        value={player.factionId}
        disabled={!editable}
        label={t.lobby.players.faction}
        onPick={(factionId) => actions.onFaction(player.id, factionId)}
      />
      <ColorSwatches
        value={player.colorIndex}
        taken={takenColors}
        disabled={!editable}
        label={t.lobby.players.color}
        onPick={(colorIndex) => actions.onColor(player.id, colorIndex)}
      />
      <span className={player.ready || player.isBot ? 'status ready' : 'status'}>
        {player.isBot ? t.lobby.players.bot : player.isHost ? '' : status}
      </span>
      {viewerIsHost && player.isBot ? (
        <button className="chip" onClick={() => actions.onRemoveBot(player.id)}>
          {t.lobby.players.removeBot}
        </button>
      ) : (
        <span />
      )}
    </li>
  )
}
