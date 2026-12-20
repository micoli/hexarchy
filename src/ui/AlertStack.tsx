import type { HudAlert } from '../game/alerts'
import { fill } from '../i18n/format'
import { useI18n } from '../i18n/language'

export const AlertStack = ({ alerts }: { alerts: HudAlert[] }) => {
  const { t } = useI18n()
  const text = (alert: HudAlert) => {
    if (alert.kind === 'hq-attacked') return t.hud.alerts.hqAttacked
    const name = t.hazards[alert.hazard as keyof typeof t.hazards] ?? alert.hazard
    if (alert.kind === 'hazard-imminent') return fill(t.hud.alerts.hazardImminent, { seconds: alert.seconds, name })
    return fill(t.hud.alerts.hazardActive, { name })
  }
  if (alerts.length === 0) return null
  return (
    <div className="alert-stack" role="alert">
      {alerts.map((alert) => (
        <div key={`${alert.kind}-${'hazard' in alert ? alert.hazard : ''}`} className="alert">
          {text(alert)}
        </div>
      ))}
    </div>
  )
}
