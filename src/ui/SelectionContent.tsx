import type { HudStats } from '../game/hudStore'
import { AbilityBar } from './AbilityBar'
import type { HudActions } from './Hud'
import { ProductionPanel } from './ProductionPanel'
import { SelectionPanel } from './SelectionPanel'

export type SelectionContentProps = Pick<HudStats, 'camp' | 'selectedUnits' | 'selectedBuilding' | 'attackMoveArmed' | 'armedAbility'> &
  Pick<HudActions, 'onProduce' | 'onResearch' | 'onStop' | 'onStance' | 'onAttackMove' | 'onAbility' | 'onBurrow'>

export const SelectionContent = ({
  camp,
  selectedUnits,
  selectedBuilding,
  attackMoveArmed,
  armedAbility,
  onProduce,
  onResearch,
  onStop,
  onStance,
  onAttackMove,
  onAbility,
  onBurrow,
}: SelectionContentProps) => {
  if (!selectedBuilding || !camp) {
    return (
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
    )
  }
  return (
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
  )
}
