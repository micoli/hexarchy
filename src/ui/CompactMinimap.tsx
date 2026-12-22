import { useState } from 'react'
import { useI18n } from '../i18n/language'
import type { Axial } from '../shared/hex'
import { MinimapCanvas, type MinimapProps } from './MinimapCanvas'

// The first tap enlarges the map, the second one aims the camera.
export const CompactMinimap = ({ onFocus, ...props }: MinimapProps) => {
  const { t } = useI18n()
  const [enlarged, setEnlarged] = useState(false)
  const onTap = (tile: Axial) => {
    setEnlarged(!enlarged)
    if (enlarged) onFocus(tile)
  }
  return (
    <section className={enlarged ? 'compact-minimap enlarged' : 'compact-minimap'} aria-label={t.hud.minimap.title}>
      <MinimapCanvas {...props} onFocus={onTap} />
    </section>
  )
}
