import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useHudStore } from '../game/hudStore'
import { useI18n } from '../i18n/language'

interface MatchInfoDialogProps {
  children: ReactNode
  onClose(): void
}

export const MatchInfoDialog = ({ children, onClose }: MatchInfoDialogProps) => {
  const { t } = useI18n()
  const { bodyId, seed } = useHudStore()
  const bodyName = t.bodies[bodyId as keyof typeof t.bodies] ?? bodyId
  return createPortal(
    <div className="dialog-backdrop help-backdrop">
      <section className="panel dialog help-dialog" role="dialog" aria-label={t.net.menu.matchInfo}>
        <header className="help-head">
          <h2>{t.net.menu.matchInfo}</h2>
          <button type="button" className="chip" aria-label={t.net.invite.close} onClick={onClose}>
            ×
          </button>
        </header>
        <div className="help-body">
          <p className="hint">
            {t.hud.body} : {bodyName} · {t.hud.seed} : {seed}
          </p>
          {children}
        </div>
      </section>
    </div>,
    document.body,
  )
}
