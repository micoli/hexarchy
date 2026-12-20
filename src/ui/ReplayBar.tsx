import { REPLAY_SPEEDS, type ReplaySpeed, type ReplayStatus } from '../game/replayPlayer'
import { fill } from '../i18n/format'
import { useI18n } from '../i18n/language'
import { AudioControls } from './AudioControls'
import { SegmentBar } from './SegmentBar'

interface ReplayBarProps {
  status: ReplayStatus
  onSpeed(speed: ReplaySpeed): void
  onTogglePause(): void
  onExit(): void
}

const clock = (ticks: number) => {
  const seconds = Math.floor(ticks / 10)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export const ReplayBar = ({ status, onSpeed, onTogglePause, onExit }: ReplayBarProps) => {
  const { t } = useI18n()
  const integrity = { pending: t.replay.integrityPending, match: t.replay.integrityMatch, drift: t.replay.integrityDrift }[status.integrity]
  return (
    <header className="panel replay-bar">
      <h2>{status.finished ? t.replay.finished : t.replay.title}</h2>
      <span className="value">
        {clock(status.tick)} / {clock(status.endTick)}
      </span>
      <SegmentBar value={status.tick} total={Math.max(1, status.endTick)} segments={24} />
      <div className="actions">
        <button className="chip" disabled={status.finished} onClick={onTogglePause}>
          {status.paused ? t.replay.resume : t.replay.pause}
        </button>
        <span className="label">{t.replay.speed}</span>
        {REPLAY_SPEEDS.map((speed) => (
          <button key={speed} className={status.speed === speed ? 'chip active' : 'chip'} onClick={() => onSpeed(speed)}>
            {fill('x{speed}', { speed })}
          </button>
        ))}
        <AudioControls />
        <button className="chip" onClick={onExit}>
          {t.replay.exit}
        </button>
      </div>
      <p className="hint">{t.replay.cameraHint}</p>
      <p className={status.integrity === 'drift' ? 'hint drift' : 'hint'}>{integrity}</p>
    </header>
  )
}
