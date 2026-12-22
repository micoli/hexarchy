import { useState } from 'react'
import { useHudStore } from '../game/hudStore'
import { closeConnection, selfPlayerOf, useSessionStore } from '../game/sessionStore'
import { useI18n } from '../i18n/language'
import { inviteLink, resumeLink } from '../net/codes'
import type { Connection } from '../net/connect'
import { ChatPanel } from './ChatPanel'
import { ConnectionOverlay } from './ConnectionOverlay'
import { GameScreen } from './GameScreen'
import { InviteDialog } from './InviteDialog'
import { LobbyModal } from './LobbyModal'
import type { LobbyActions } from './lobbyActions'
import { OutcomePanel } from './OutcomePanel'
import { usePhonePortrait } from './phoneUi'
import { ResumeLinkDialog } from './ResumeLinkDialog'
import { RosterPanel } from './RosterPanel'
import { SessionMenu } from './SessionMenu'
import { SpectatorBanner } from './SpectatorBanner'
import { useSecondsSince } from './useSecondsSince'

type Dialog = 'invite' | 'resume' | null

const baseUrl = () => `${window.location.origin}${window.location.pathname}`

const lobbyActions = (connection: Connection, selfId: string): LobbyActions => {
  const { session } = connection
  return {
    onFaction: (playerId, factionId) =>
      session.act(playerId === selfId ? { kind: 'setFaction', factionId } : { kind: 'setBot', playerId, factionId }),
    onColor: (playerId, colorIndex) =>
      session.act(playerId === selfId ? { kind: 'setColor', colorIndex } : { kind: 'setBot', playerId, colorIndex }),
    onReady: (ready) => session.act({ kind: 'setReady', ready }),
    onConfigure: (changes) => session.act({ kind: 'configure', changes }),
    onAddBot: () => session.act({ kind: 'addBot' }),
    onRemoveBot: (playerId) => session.act({ kind: 'removeBot', playerId }),
    onStart: () => session.act({ kind: 'start' }),
  }
}

export const MatchScreen = ({ connection }: { connection: Connection }) => {
  const { t } = useI18n()
  const { room, selfId, error, awaySince } = useSessionStore()
  const [dialog, setDialog] = useState<Dialog>(null)
  const outcome = useHudStore((state) => state.outcome)
  const [dismissedOutcome, setDismissedOutcome] = useState(false)
  const seconds = useSecondsSince(awaySince)
  const self = selfPlayerOf(room, selfId)
  const spectating = self?.role === 'spectator' || self?.eliminated === true
  const portrait = usePhonePortrait()
  const social =
    room && selfId && room.phase !== 'lobby' ? (
      <div className="social">
        <RosterPanel players={room.players} selfId={selfId} />
        <ChatPanel messages={room.chat} onSend={(text) => connection.session.act({ kind: 'chat', text })} />
      </div>
    ) : undefined

  return (
    <main className="game">
      {room && selfId ? (
        <>
          <GameScreen
            connection={connection}
            room={room}
            social={portrait ? undefined : social}
            menu={
              room.phase === 'lobby' ? undefined : (
                <SessionMenu
                  canReturnToLobby={self?.isHost ?? false}
                  onInvite={() => setDialog('invite')}
                  onResumeLink={() => setDialog('resume')}
                  onBackToLobby={() => connection.session.act({ kind: 'backToLobby' })}
                  onLeave={closeConnection}
                  matchInfo={portrait ? { content: social, messages: room.chat } : undefined}
                />
              )
            }
          />
          {room.phase === 'lobby' ? (
            <LobbyModal
              room={room}
              selfId={selfId}
              code={connection.code}
              actions={lobbyActions(connection, selfId)}
              onInvite={() => setDialog('invite')}
              onLeave={closeConnection}
            />
          ) : (
            <>
              {spectating && <SpectatorBanner eliminated={self?.eliminated === true} />}
              {outcome && !dismissedOutcome && (
                <OutcomePanel
                  outcome={outcome}
                  selfCamp={spectating ? null : (self?.camp ?? null)}
                  camps={room.players
                    .filter((player) => player.camp !== null)
                    .map((player) => ({ camp: player.camp!, name: player.name, colorIndex: player.colorIndex }))}
                  onClose={() => setDismissedOutcome(true)}
                />
              )}
            </>
          )}
        </>
      ) : (
        <div className="dialog-backdrop">
          <section className="panel dialog">
            <h2>{t.net.connecting}</h2>
            <div className="actions">
              <button className="chip" onClick={closeConnection}>
                {t.net.leave}
              </button>
            </div>
          </section>
        </div>
      )}
      {error && <ConnectionOverlay kind={error} seconds={seconds} onLeave={closeConnection} />}
      {dialog === 'invite' && (
        <InviteDialog code={connection.code} link={inviteLink(baseUrl(), connection.code)} onClose={() => setDialog(null)} />
      )}
      {dialog === 'resume' && (
        <ResumeLinkDialog link={resumeLink(baseUrl(), connection.code, connection.token)} onClose={() => setDialog(null)} />
      )}
    </main>
  )
}
