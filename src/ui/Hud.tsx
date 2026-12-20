import type { BuildingId } from '../content/buildings'
import type { Stance } from '../content/combat'
import type { UnitId } from '../content/units'
import type { HudStats } from '../game/hudStore'
import { useI18n } from '../i18n/language'
import type { Axial } from '../shared/hex'
import { AbilityBar } from './AbilityBar'
import { AlertStack } from './AlertStack'
import { AudioControls } from './AudioControls'
import { BuildMenu } from './BuildMenu'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Minimap } from './Minimap'
import { Notice } from './Notice'
import { ProductionPanel } from './ProductionPanel'
import { ResourceBar } from './ResourceBar'
import { SelectionPanel } from './SelectionPanel'

export interface HudActions {
  onRotate(direction: 1 | -1): void
  onBuild(building: BuildingId): void
  onCancelPlacement(): void
  onProduce(unit: UnitId): void
  onResearch(): void
  onStop(): void
  onStance(stance: Stance): void
  onAttackMove(): void
  onAbility(slot: number): void
  onBurrow(burrowed: boolean): void
  onFocus(tile: Axial): void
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
  alerts,
  attackMoveArmed,
  armedAbility,
  map,
  minimap,
  campColors,
  onRotate,
  onBuild,
  onCancelPlacement,
  onProduce,
  onResearch,
  onStop,
  onStance,
  onAttackMove,
  onAbility,
  onBurrow,
  onFocus,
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
            <AudioControls />
          </div>
        </header>
      </div>
      <AlertStack alerts={alerts} />
      {activeNotice && <Notice reason={activeNotice.reason} />}
      <div className="bottom-row">
        {selectedBuilding && camp ? (
          <ProductionPanel building={selectedBuilding} camp={camp} onProduce={onProduce} onResearch={onResearch}>
            <AbilityBar
              factionId={camp.factionId}
              crystal={camp.crystal}
              tier={camp.tier}
              cooldowns={camp.abilityCooldowns}
              armed={armedAbility}
              onArm={onAbility}
            />
          </ProductionPanel>
        ) : (
          <SelectionPanel
            units={selectedUnits}
            attackMoveArmed={attackMoveArmed}
            onStop={onStop}
            onStance={onStance}
            onAttackMove={onAttackMove}
            camp={camp}
            armedAbility={armedAbility}
            onAbility={onAbility}
            onBurrow={onBurrow}
          />
        )}
        <footer className="panel help">{t.hud.help}</footer>
        <div className="side-column">
          <Minimap map={map} data={minimap} campColors={campColors} onFocus={onFocus} />
          {camp && (
            <BuildMenu
              ore={camp.ore}
              crystal={camp.crystal}
              factionId={camp.factionId}
              tier={camp.tier}
              placing={placing}
              onBuild={onBuild}
              onCancel={onCancelPlacement}
            />
          )}
        </div>
      </div>
    </div>
  )
}
