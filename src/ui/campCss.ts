import { CAMP_COLORS } from '../content/campColors'

export const cssColor = (colorIndex: number) => `#${(CAMP_COLORS[colorIndex] ?? 0x5f8aa6).toString(16).padStart(6, '0')}`

export const cssHex = (color: number) => `#${color.toString(16).padStart(6, '0')}`
