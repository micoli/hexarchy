import { useI18n } from '../i18n/language'
import type { CampSnapshot } from '../shared/snapshot'

interface ResourceBarProps {
  camp: CampSnapshot | null
  tick: number
  duration: number
}

const TICKS_PER_SECOND = 10

const clock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

export const ResourceBar = ({ camp, tick, duration }: ResourceBarProps) => {
  const { t } = useI18n()
  const seconds = Math.floor(tick / TICKS_PER_SECOND)
  const population = camp?.population ?? 0
  const populationCap = camp?.populationCap ?? 0
  return (
    <section className="panel resource-bar">
      <span className="stat">
        <span className="label">{t.hud.resources.ore}</span>
        <span className="value">{camp?.ore ?? 0}</span>
      </span>
      <span className="stat">
        <span className="label">{t.hud.resources.crystal}</span>
        <span className="value">{camp?.crystal ?? 0}</span>
      </span>
      <span className="stat">
        <span className="label">{t.hud.resources.tier}</span>
        <span className="value">{camp?.tier ?? 1}</span>
      </span>
      <span className="stat">
        <span className="label">{t.hud.resources.population}</span>
        <span className={populationCap > 0 && population >= populationCap ? 'value warn' : 'value'}>
          {population}/{populationCap}
        </span>
      </span>
      <span className="stat">
        <span className="label">{t.hud.resources.time}</span>
        <span className="value">
          {clock(seconds)} / {clock(duration * 60)}
        </span>
      </span>
    </section>
  )
}
