import { useI18n } from '../i18n/language'
import { CollapsiblePanel } from './CollapsiblePanel'
import { MinimapCanvas, type MinimapProps } from './MinimapCanvas'

export const Minimap = (props: MinimapProps) => {
  const { t } = useI18n()
  return (
    <CollapsiblePanel className="minimap" title={t.hud.minimap.title} storageKey="minimap">
      <MinimapCanvas {...props} />
    </CollapsiblePanel>
  )
}
