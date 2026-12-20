import { useI18n } from '../i18n/language'

interface SessionMenuProps {
  canReturnToLobby: boolean
  onInvite(): void
  onResumeLink(): void
  onBackToLobby(): void
  onLeave(): void
}

export const SessionMenu = ({ canReturnToLobby, onInvite, onResumeLink, onBackToLobby, onLeave }: SessionMenuProps) => {
  const { t } = useI18n()
  return (
    <nav className="panel session-menu">
      <button className="chip" onClick={onInvite}>
        {t.net.menu.invite}
      </button>
      <button className="chip" onClick={onResumeLink}>
        {t.net.menu.resumeLink}
      </button>
      {canReturnToLobby && (
        <button className="chip" onClick={onBackToLobby}>
          {t.net.menu.backToLobby}
        </button>
      )}
      <button className="chip" onClick={onLeave}>
        {t.net.menu.leave}
      </button>
    </nav>
  )
}
