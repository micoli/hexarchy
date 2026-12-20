import type { BuildingId } from '../content/buildings'
import type { UnitId } from '../content/units'
import type { HudStats } from '../game/hudStore'
import { useI18n } from '../i18n/language'
import { BuildMenu } from './BuildMenu'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Notice } from './Notice'
import { ProductionPanel } from './ProductionPanel'
import { ResourceBar } from './ResourceBar'
import { SelectionPanel } from './SelectionPanel'

export interface HudActions {
  onRotate(direction: 1 | -1): void
  onBuild(building: BuildingId): void
  onCancelPlacement(): void
  onProduce(unit: UnitId): void
}

type HudProps = HudStats & HudActions

export const Hud = ({
  tick,
  seed,
  bodyId,
  duration,
  camp,
  selectedUnits,
  selectedBuilding,
  placing,
  notice,
  onRotate,
  onBuild,
  onCancelPlacement,
  onProduce,
}: HudProps) => {
  const { t } = useI18n()
  const bodyName = t.bodies[bodyId as keyof typeof t.bodies] ?? bodyId
  const activeNotice = notice && tick <= notice.untilTick ? notice : null
  return (
    <div className="hud">
      <div className="top-row">
        <ResourceBar camp={camp} tick={tick} duration={duration} />
        <header className="panel meta">
          <h1>{t.title}</h1>
          <span className="label">{t.hud.body}</span>
          <span className="value">{bodyName}</span>
          <span className="label">{t.hud.seed}</span>
          <span className="value">{seed}</span>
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
      </div>
      {activeNotice && <Notice reason={activeNotice.reason} />}
      <div className="bottom-row">
        {selectedBuilding && camp ? (
          <ProductionPanel building={selectedBuilding} camp={camp} onProduce={onProduce} />
        ) : (
          <SelectionPanel units={selectedUnits} />
        )}
        <footer className="panel help">{t.hud.help}</footer>
        <BuildMenu ore={camp?.ore ?? 0} crystal={camp?.crystal ?? 0} placing={placing} onBuild={onBuild} onCancel={onCancelPlacement} />
      </div>
    </div>
  )
}
