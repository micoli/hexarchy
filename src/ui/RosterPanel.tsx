import { useI18n } from '../i18n/language'
import type { PlayerView } from '../shared/lobby'
import { CollapsiblePanel } from './CollapsiblePanel'
import { ColorDot } from './ColorDot'

interface RosterPanelProps {
  players: PlayerView[]
  selfId: string
}

export const RosterPanel = ({ players, selfId }: RosterPanelProps) => {
  const { t } = useI18n()
  const seated = players.filter((player) => player.role === 'player')
  const spectators = players.filter((player) => player.role === 'spectator')
  const state = (player: PlayerView) => {
    if (player.eliminated) return t.net.roster.eliminated
    if (player.controller === 'bot' && !player.isBot) return t.net.roster.bot
    if (player.presence === 'away') return t.net.roster.away
    return null
  }
  return (
    <CollapsiblePanel className="roster" title={t.net.roster.title} storageKey="roster">
      <ul>
        {seated.map((player) => (
          <li key={player.id} className={player.id === selfId ? 'self' : undefined}>
            <ColorDot colorIndex={player.colorIndex} />
            <span>{player.name}</span>
            {state(player) && <span className="tag away">{state(player)}</span>}
          </li>
        ))}
      </ul>
      {spectators.length > 0 && (
        <p className="hint">
          {t.net.roster.spectator} : {spectators.map((player) => player.name).join(', ')}
        </p>
      )}
    </CollapsiblePanel>
  )
}
