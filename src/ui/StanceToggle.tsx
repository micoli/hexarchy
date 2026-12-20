import type { Stance } from '../content/combat'
import { useI18n } from '../i18n/language'

interface StanceToggleProps {
  // Null when the selection mixes both Stances.
  stance: Stance | null
  onChange(stance: Stance): void
}

const STANCES: readonly Stance[] = ['aggressive', 'defensive']

export const StanceToggle = ({ stance, onChange }: StanceToggleProps) => {
  const { t } = useI18n()
  return (
    <div className="stance">
      <span className="label">{t.hud.selection.stance}</span>
      {STANCES.map((candidate) => (
        <button
          key={candidate}
          className={candidate === stance ? 'chip active' : 'chip'}
          aria-pressed={candidate === stance}
          onClick={() => onChange(candidate)}
        >
          {t.hud.selection[candidate]}
        </button>
      ))}
    </div>
  )
}
