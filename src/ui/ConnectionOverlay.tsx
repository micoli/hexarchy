import { fill } from '../i18n/format'
import { useI18n } from '../i18n/language'

interface ConnectionOverlayProps {
  kind: 'hostAway' | 'replaced'
  seconds: number
  onLeave(): void
}

export const ConnectionOverlay = ({ kind, seconds, onLeave }: ConnectionOverlayProps) => {
  const { t } = useI18n()
  return (
    <div className="dialog-backdrop">
      <section className="panel dialog" role="alertdialog">
        <h2 className="warn">{kind === 'hostAway' ? fill(t.net.hostAway, { seconds }) : t.net.replaced}</h2>
        {kind === 'hostAway' && <p className="hint">{t.net.hostAwayHint}</p>}
        <div className="actions">
          <button className="chip" onClick={onLeave}>
            {t.net.leave}
          </button>
        </div>
      </section>
    </div>
  )
}
