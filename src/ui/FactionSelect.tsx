import { FACTIONS } from '../content/factions'
import { useI18n } from '../i18n/language'

interface FactionSelectProps {
  value: string
  disabled: boolean
  label: string
  onPick(factionId: string): void
}

export const FactionSelect = ({ value, disabled, label, onPick }: FactionSelectProps) => {
  const { t } = useI18n()
  return (
    <select className="field" value={value} disabled={disabled} aria-label={label} onChange={(event) => onPick(event.target.value)}>
      {FACTIONS.map(({ id }) => (
        <option key={id} value={id}>
          {t.factions[id].name}
        </option>
      ))}
    </select>
  )
}
