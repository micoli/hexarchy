import { createPortal } from 'react-dom'
import { FACTIONS } from '../content/factions'
import { useI18n } from '../i18n/language'
import { FactionCard } from './FactionCard'
import { ProductionChain } from './ProductionChain'

export const HelpDialog = ({ onClose }: { onClose(): void }) => {
  const { t } = useI18n()
  return createPortal(
    <div className="dialog-backdrop help-backdrop">
      <section className="panel dialog help-dialog" role="dialog" aria-label={t.help.title}>
        <header className="help-head">
          <h2>{t.help.title}</h2>
          <button type="button" className="chip" aria-label={t.net.invite.close} onClick={onClose}>
            ×
          </button>
        </header>
        <div className="help-body">
          <h3>{t.help.principleTitle}</h3>
          {t.help.principle.map((line) => (
            <p key={line} className="hint">
              {line}
            </p>
          ))}
          <ProductionChain />
          <p className="hint">{t.help.eliteNote}</p>
          <h3>{t.lobby.preview.title}</h3>
          <div className="faction-grid">
            {FACTIONS.map(({ id, abilities }) => (
              <FactionCard key={id} factionId={id} abilities={abilities} />
            ))}
          </div>
        </div>
        <div className="actions">
          <button type="button" className="chip" onClick={onClose}>
            {t.net.invite.close}
          </button>
        </div>
      </section>
    </div>,
    document.body,
  )
}
