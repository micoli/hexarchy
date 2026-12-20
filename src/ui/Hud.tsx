import type { HudStats } from '../game/hudStore'
import { useI18n } from '../i18n/language'
import { LanguageSwitcher } from './LanguageSwitcher'

interface HudProps extends HudStats {
  onRotate(direction: 1 | -1): void
}

export const Hud = ({ tick, seed, bodyId, unitCount, selectedCount, onRotate }: HudProps) => {
  const { t } = useI18n()
  const bodyName = t.bodies[bodyId as keyof typeof t.bodies] ?? bodyId
  return (
    <div className="hud">
      <header className="panel top">
        <h1>{t.title}</h1>
        <dl>
          <div>
            <dt>{t.hud.body}</dt>
            <dd>{bodyName}</dd>
          </div>
          <div>
            <dt>{t.hud.seed}</dt>
            <dd>{seed}</dd>
          </div>
          <div>
            <dt>{t.hud.tick}</dt>
            <dd>{tick}</dd>
          </div>
          <div>
            <dt>{t.hud.units}</dt>
            <dd>{unitCount}</dd>
          </div>
          <div>
            <dt>{t.hud.selection}</dt>
            <dd>{selectedCount}</dd>
          </div>
        </dl>
        <div className="actions">
          <button className="chip" aria-label={t.hud.rotateLeft} onClick={() => onRotate(-1)}>
            ⟲
          </button>
          <button className="chip" aria-label={t.hud.rotateRight} onClick={() => onRotate(1)}>
            ⟳
          </button>
          <LanguageSwitcher />
        </div>
      </header>
      <footer className="panel help">{t.hud.help}</footer>
    </div>
  )
}
