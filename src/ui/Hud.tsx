import type { ReactNode } from 'react'
import type { BuildingId } from '../content/buildings'
import type { Stance } from '../content/combat'
import type { UnitId } from '../content/units'
import type { HudStats } from '../game/hudStore'
import { useI18n } from '../i18n/language'
import type { Axial } from '../shared/hex'
import { ActionDock } from './ActionDock'
import { AlertStack } from './AlertStack'
import { BuildMenu } from './BuildMenu'
import { CollapsiblePanel } from './CollapsiblePanel'
import { Minimap } from './Minimap'
import { Notice } from './Notice'
import { PortraitHud } from './PortraitHud'
import { usePhonePortrait } from './phoneUi'
import { ResourceBar } from './ResourceBar'
import { SelectionContent } from './SelectionContent'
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

export type HudProps = HudStats & HudActions & { menu?: ReactNode; social?: ReactNode }

const WideHud = ({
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
        <SelectionContent
          camp={camp}
          selectedUnits={selectedUnits}
          selectedBuilding={selectedBuilding}
          attackMoveArmed={attackMoveArmed}
          armedAbility={armedAbility}
          onProduce={onProduce}
          onResearch={onResearch}
          onStop={onStop}
          onStance={onStance}
          onAttackMove={onAttackMove}
          onAbility={onAbility}
          onBurrow={onBurrow}
        />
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

export const Hud = (props: HudProps) => (usePhonePortrait() ? <PortraitHud {...props} /> : <WideHud {...props} />)
