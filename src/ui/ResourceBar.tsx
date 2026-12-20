import { useI18n } from '../i18n/language'
import type { CampSnapshot } from '../shared/snapshot'
import { SegmentBar } from './SegmentBar'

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
  return (
    <section className="panel resource-bar">
      <div className="stat">
        <span className="label">{t.hud.resources.ore}</span>
        <span className="value big">{camp?.ore ?? 0}</span>
      </div>
      <div className="stat">
        <span className="label">{t.hud.resources.crystal}</span>
        <span className="value big">{camp?.crystal ?? 0}</span>
      </div>
      <div className="stat">
        <span className="label">{t.hud.resources.tier}</span>
        <span className="value big">{camp?.tier ?? 1}</span>
      </div>
      <div className="stat">
        <span className="label">{t.hud.resources.population}</span>
        <span className="value big">
          {camp?.population ?? 0}/{camp?.populationCap ?? 0}
        </span>
        <SegmentBar value={camp?.population ?? 0} total={camp?.populationCap ?? 0} segments={12} />
      </div>
      <div className="stat">
        <span className="label">{t.hud.resources.time}</span>
        <span className="value big">
          {clock(seconds)} / {clock(duration * 60)}
        </span>
      </div>
    </section>
  )
}
