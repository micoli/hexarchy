import { type ReactNode, useState } from 'react'
import { useI18n } from '../i18n/language'
import type { ChatMessage } from '../shared/lobby'
import { AudioControls } from './AudioControls'
import { BurgerMenu } from './BurgerMenu'
import { ConfirmDialog } from './ConfirmDialog'
import { HelpDialog } from './HelpDialog'
import { LanguageSwitcher } from './LanguageSwitcher'
import { MatchInfoDialog } from './MatchInfoDialog'
import { usePhoneUi } from './phoneUi'
import { useUnreadMessages } from './useUnreadMessages'

interface SessionMenuProps {
  canReturnToLobby: boolean
  onInvite(): void
  onResumeLink(): void
  onBackToLobby(): void
  onLeave(): void
  matchInfo?: { content: ReactNode; messages: ChatMessage[] }
}

type Confirmation = 'backToLobby' | 'leave'

export const SessionMenu = ({ canReturnToLobby, onInvite, onResumeLink, onBackToLobby, onLeave, matchInfo }: SessionMenuProps) => {
  const { t } = useI18n()
  const [confirming, setConfirming] = useState<Confirmation | null>(null)
  const [helping, setHelping] = useState(false)
  const [phoneUi, togglePhoneUi] = usePhoneUi()
  const [showingInfo, setShowingInfo] = useState(false)
  const [unread, markRead] = useUnreadMessages(matchInfo?.messages ?? [])
  const closeInfo = () => {
    markRead()
    setShowingInfo(false)
  }
  const confirm = () => {
    const action = confirming === 'backToLobby' ? onBackToLobby : onLeave
    setConfirming(null)
    action()
  }
  return (
    <>
      <BurgerMenu badge={showingInfo ? 0 : unread}>
        {(close) => {
          const run = (action: () => void) => () => {
            close()
            action()
          }
          return (
            <>
              {matchInfo && (
                <button type="button" role="menuitem" className="menu-item" onClick={run(() => setShowingInfo(true))}>
                  {t.net.menu.matchInfo}
                  {unread > 0 && <span className="badge">{unread}</span>}
                </button>
              )}
              <button type="button" role="menuitem" className="menu-item" onClick={run(() => setHelping(true))}>
                {t.net.menu.help}
              </button>
              <button type="button" role="menuitem" className="menu-item" onClick={run(onInvite)}>
                {t.net.menu.invite}
              </button>
              <button type="button" role="menuitem" className="menu-item" onClick={run(onResumeLink)}>
                {t.net.menu.resumeLink}
              </button>
              {canReturnToLobby && (
                <button type="button" role="menuitem" className="menu-item" onClick={run(() => setConfirming('backToLobby'))}>
                  {t.net.menu.backToLobby}
                </button>
              )}
              <button type="button" role="menuitem" className="menu-item" onClick={run(() => setConfirming('leave'))}>
                {t.net.menu.leave}
              </button>
              <button type="button" role="menuitemcheckbox" aria-checked={phoneUi} className="menu-item" onClick={togglePhoneUi}>
                {phoneUi ? '☑' : '☐'} {t.net.menu.phoneUi}
              </button>
              <div className="menu-settings">
                <LanguageSwitcher />
                <AudioControls />
              </div>
            </>
          )
        }}
      </BurgerMenu>
      {matchInfo && showingInfo && <MatchInfoDialog onClose={closeInfo}>{matchInfo.content}</MatchInfoDialog>}
      {helping && <HelpDialog onClose={() => setHelping(false)} />}
      {confirming && (
        <ConfirmDialog
          title={t.net.confirm[confirming].title}
          message={t.net.confirm[confirming].message}
          onConfirm={confirm}
          onCancel={() => setConfirming(null)}
        />
      )}
    </>
  )
}
