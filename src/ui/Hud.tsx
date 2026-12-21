import type { ReactNode } from 'react'
import type { BuildingId } from '../content/buildings'
import type { Stance } from '../content/combat'
import type { UnitId } from '../content/units'
import type { HudStats } from '../game/hudStore'
import { useI18n } from '../i18n/language'
import type { Axial } from '../shared/hex'
import { AbilityBar } from './AbilityBar'
import { ActionDock } from './ActionDock'
import { AlertStack } from './AlertStack'
import { BuildMenu } from './BuildMenu'
import { CollapsiblePanel } from './CollapsiblePanel'
import { Minimap } from './Minimap'
import { Notice } from './Notice'
import { ProductionPanel } from './ProductionPanel'
import { ResourceBar } from './ResourceBar'
import { SelectionPanel } from './SelectionPanel'
import { TitleCard } from './TitleCard'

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
  onPing(): void
  onLasso(): void
  onSelectArmy(): void
  onCancel(): void
}

type HudProps = HudStats & HudActions & { menu?: ReactNode; social?: ReactNode }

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
  pingArmed,
  lassoArmed,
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
  onPing,
  onLasso,
  onSelectArmy,
  onCancel,
  menu,
  social,
}: HudProps) => {
  const { t } = useI18n()
  const bodyName = t.bodies[bodyId as keyof typeof t.bodies] ?? bodyId
  const activeNotice = notice && tick <= notice.untilTick ? notice : null
  return (
    <div className="hud">
      <div className="top-row">
        <div className="top-left">
          <ResourceBar camp={camp} tick={tick} duration={duration} />
          {social}
        </div>
        <TitleCard menu={menu} bodyName={bodyName} seed={seed} onRotate={onRotate} />
      </div>
      <ActionDock
        modeActive={placing !== null || attackMoveArmed || armedAbility !== null || pingArmed || lassoArmed}
        pingArmed={pingArmed}
        lassoArmed={lassoArmed}
        onPing={onPing}
        onLasso={onLasso}
        onSelectArmy={onSelectArmy}
        onCancel={onCancel}
      />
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
        <CollapsiblePanel className="help" title={t.hud.helpTitle} storageKey="help">
          {t.hud.help}
        </CollapsiblePanel>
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
