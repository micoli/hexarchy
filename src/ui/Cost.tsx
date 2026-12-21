import { useI18n } from '../i18n/language'
import { ResourceIcon } from './ResourceIcon'

interface CostProps {
  ore?: number
  crystal?: number
}

export const Cost = ({ ore = 0, crystal = 0 }: CostProps) => {
  const { t } = useI18n()
  return (
    <span className="cost">
      {ore > 0 && (
        <span className="cost-item">
          <ResourceIcon kind="ore" label={t.hud.resources.ore} />
          {ore}
        </span>
      )}
      {crystal > 0 && (
        <span className="cost-item">
          <ResourceIcon kind="crystal" label={t.hud.resources.crystal} />
          {crystal}
        </span>
      )}
    </span>
  )
}
