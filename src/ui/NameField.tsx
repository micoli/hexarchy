import { NAME_MAX_LENGTH } from '../content/netRules'
import { useI18n } from '../i18n/language'

interface NameFieldProps {
  value: string
  onChange(name: string): void
}

export const NameField = ({ value, onChange }: NameFieldProps) => {
  const { t } = useI18n()
  return (
    <label className="stat">
      <span className="label">{t.home.nameLabel}</span>
      <input
        className="field"
        value={value}
        maxLength={NAME_MAX_LENGTH}
        placeholder={t.home.namePlaceholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}
