import { useState } from 'react'
import { MIN_CAMPS } from '../content/matchPresets'
import { useI18n } from '../i18n/language'
import type { RoomState } from '../shared/lobby'
import { LobbyGameTab } from './LobbyGameTab'
import { LobbyPlayersTab } from './LobbyPlayersTab'
import { LobbyPreviewTab } from './LobbyPreviewTab'
import { LobbyTabBar } from './LobbyTabBar'
import type { LobbyActions } from './lobbyActions'
import type { LobbyTab } from './lobbyTabs'

interface LobbyModalProps {
  room: RoomState
  selfId: string
  code: string
  actions: LobbyActions
  onInvite(): void
  onLeave(): void
}

export const LobbyModal = ({ room, selfId, code, actions, onInvite, onLeave }: LobbyModalProps) => {
  const { t } = useI18n()
  const [tab, setTab] = useState<LobbyTab>('players')
  const self = room.players.find((player) => player.id === selfId)
  const isHost = self?.isHost ?? false
  const seated = room.players.filter((player) => player.role === 'player')
  const botsOnly = room.settings.botsOnly
  const humansReady = seated.every((player) => player.isHost || player.isBot || (player.ready && player.presence === 'connected'))
  const full = (botsOnly ? seated.filter((player) => player.isBot) : seated).length >= room.settings.maxCamps
  const canStart = botsOnly ? seated.filter((player) => player.isBot).length >= MIN_CAMPS : seated.length >= MIN_CAMPS && humansReady
  return (
    <div className="lobby-backdrop">
      <section className="panel lobby" role="dialog" aria-label={t.lobby.title}>
        <header className="lobby-head">
          <h2>{t.lobby.title}</h2>
          <span className="label">{t.lobby.code}</span>
          <span className="value big">{code}</span>
        </header>
        <LobbyTabBar active={tab} onSelect={setTab} />
        <div className="lobby-body">
          {tab === 'players' && <LobbyPlayersTab players={room.players} selfId={selfId} actions={actions} />}
          {tab === 'game' && <LobbyGameTab settings={room.settings} editable={isHost} onConfigure={actions.onConfigure} />}
          {tab === 'preview' && <LobbyPreviewTab bodyId={room.settings.bodyId} />}
        </div>
        <footer className="lobby-foot">
          {isHost && tab === 'players' && (
            <button className="chip" disabled={full} onClick={actions.onAddBot}>
              {full ? t.lobby.players.full : t.lobby.players.addBot}
            </button>
          )}
          <button className="chip" onClick={onInvite}>
            {t.lobby.invite}
          </button>
          <button className="chip" onClick={onLeave}>
            {t.lobby.leave}
          </button>
          {isHost ? (
            <button
              className="action primary"
              disabled={!canStart}
              title={canStart ? undefined : t.lobby.startBlocked}
              onClick={actions.onStart}
            >
              {t.lobby.start}
            </button>
          ) : (
            <>
              <span className="hint">{t.lobby.waitingHost}</span>
              <button className="action primary" onClick={() => actions.onReady(!self?.ready)}>
                {self?.ready ? t.lobby.cancelReady : t.lobby.ready}
              </button>
            </>
          )}
        </footer>
      </section>
    </div>
  )
}
