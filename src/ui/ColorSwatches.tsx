import { CAMP_COLORS } from '../content/campColors'
import { cssColor } from './campCss'

interface ColorSwatchesProps {
  value: number
  taken: readonly number[]
  disabled: boolean
  label: string
  onPick(colorIndex: number): void
}

export const ColorSwatches = ({ value, taken, disabled, label, onPick }: ColorSwatchesProps) => (
  <fieldset className="swatches" aria-label={label}>
    {CAMP_COLORS.map((_, index) => {
      const unavailable = disabled || (taken.includes(index) && index !== value)
      return (
        <button
          key={index}
          className={index === value ? 'swatch selected' : 'swatch'}
          style={{ background: cssColor(index) }}
          disabled={unavailable}
          aria-label={`${label} ${index + 1}`}
          aria-pressed={index === value}
          onClick={() => onPick(index)}
        />
      )
    })}
  </fieldset>
)
