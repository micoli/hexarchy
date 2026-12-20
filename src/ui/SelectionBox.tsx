import type { ScreenRect } from '../game/hudStore'

export const SelectionBox = ({ rect }: { rect: ScreenRect | null }) => {
  if (!rect) return null
  return <div className="selection-box" style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }} />
}
