import { useI18n } from '../i18n/language'

interface ActionDockProps {
  modeActive: boolean
  pingArmed: boolean
  lassoArmed: boolean
  onPing(): void
  onLasso(): void
  onSelectArmy(): void
  onCancel(): void
}

export const ActionDock = ({ modeActive, pingArmed, lassoArmed, onPing, onLasso, onSelectArmy, onCancel }: ActionDockProps) => {
  const { t } = useI18n()
  return (
    <div className="action-dock">
      {modeActive && (
        <button
          type="button"
          className="dock-button cancel"
          aria-label={t.hud.actions.cancel}
          title={t.hud.actions.cancel}
          onClick={onCancel}
        >
          ✕
        </button>
      )}
      <button
        type="button"
        className={lassoArmed ? 'dock-button active' : 'dock-button'}
        aria-label={t.hud.actions.lasso}
        aria-pressed={lassoArmed}
        title={t.hud.actions.lasso}
        onClick={onLasso}
      >
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeDasharray="3 2.5"
          aria-hidden="true"
        >
          <rect x="4" y="5" width="16" height="14" />
        </svg>
      </button>
      <button type="button" className="dock-button" aria-label={t.hud.actions.army} title={t.hud.actions.army} onClick={onSelectArmy}>
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" />
        </svg>
      </button>
      <button
        type="button"
        className={pingArmed ? 'dock-button active' : 'dock-button'}
        aria-label={t.hud.actions.ping}
        aria-pressed={pingArmed}
        title={t.hud.actions.ping}
        onClick={onPing}
      >
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z" />
          <circle cx="12" cy="10" r="2" />
        </svg>
      </button>
    </div>
  )
}
