import { FACTIONS } from '../content/factions'
import { useI18n } from '../i18n/language'
import { Select } from './Select'

interface FactionSelectProps {
  value: string
  disabled: boolean
  label: string
  onPick(factionId: string): void
}

export const FactionSelect = ({ value, disabled, label, onPick }: FactionSelectProps) => {
  const { t } = useI18n()
  const options = FACTIONS.map(({ id }) => ({ value: id as string, label: t.factions[id].name }))
  return <Select label={label} options={options} value={value} disabled={disabled} onPick={onPick} />
}
