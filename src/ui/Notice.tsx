import { useI18n } from '../i18n/language'
import type { RejectReason } from '../shared/orders'

export const Notice = ({ reason }: { reason: RejectReason }) => {
  const { t } = useI18n()
  return (
    <div className="alert" role="alert">
      {t.hud.reasons[reason]}
    </div>
  )
}
