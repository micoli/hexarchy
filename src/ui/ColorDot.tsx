import { cssColor } from './campCss'

export const ColorDot = ({ colorIndex }: { colorIndex: number }) => (
  <span className="color-dot" style={{ background: cssColor(colorIndex) }} />
)
