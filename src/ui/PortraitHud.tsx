import { useI18n } from '../i18n/language'
import { ActionDock } from './ActionDock'
import { AlertStack } from './AlertStack'
import { BottomSheet } from './BottomSheet'
import { CompactMinimap } from './CompactMinimap'
import type { HudProps } from './Hud'
import { Notice } from './Notice'
import { ResourceBar } from './ResourceBar'

export const PortraitHud = (props: HudProps) => {
  const { t } = useI18n()
  const { tick, notice, menu } = props
  const activeNotice = notice && tick <= notice.untilTick ? notice : null
  return (
    <div className="hud portrait">
      <div className="portrait-top">
        <ResourceBar camp={props.camp} tick={tick} duration={props.duration} />
        <div className="portrait-menu">{menu}</div>
      </div>
      <div className="portrait-field">
        <AlertStack alerts={props.alerts} />
        {activeNotice && <Notice reason={activeNotice.reason} />}
        <div className="portrait-map">
          <CompactMinimap map={props.map} data={props.minimap} campColors={props.campColors} onFocus={props.onFocus} />
          <div className="actions">
            <button type="button" className="chip" aria-label={t.hud.rotateLeft} onClick={() => props.onRotate(-1)}>
              ⟲
            </button>
            <button type="button" className="chip" aria-label={t.hud.rotateRight} onClick={() => props.onRotate(1)}>
              ⟳
            </button>
          </div>
        </div>
        <ActionDock
          modeActive={props.placing !== null || props.attackMoveArmed || props.armedAbility !== null || props.pingArmed || props.lassoArmed}
          pingArmed={props.pingArmed}
          lassoArmed={props.lassoArmed}
          onPing={props.onPing}
          onLasso={props.onLasso}
          onSelectArmy={props.onSelectArmy}
          onCancel={props.onCancel}
        />
      </div>
      <BottomSheet {...props} />
    </div>
  )
}
