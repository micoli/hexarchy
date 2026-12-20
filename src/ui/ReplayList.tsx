import { fill } from '../i18n/format'
import { useI18n } from '../i18n/language'
import type { ReplayRecord } from '../shared/replay'
import { ColorDot } from './ColorDot'

interface ReplayListProps {
  replays: ReplayRecord[]
  onPlay(record: ReplayRecord): void
  onDelete(id: string): void
}

export const ReplayList = ({ replays, onPlay, onDelete }: ReplayListProps) => {
  const { t, language } = useI18n()
  return (
    <section className="replay-list">
      <h2>{t.replay.title}</h2>
      {replays.length === 0 && <p className="hint">{t.replay.empty}</p>}
      <ul>
        {replays.map((record) => (
          <li key={record.id} className="replay-row">
            <div className="stat">
              <span className="value">
                {t.bodies[record.bodyId as keyof typeof t.bodies] ?? record.bodyId} · {record.duration} {t.lobby.game.minutes}
              </span>
              <span className="label">
                {new Date(record.savedAt).toLocaleString(language)} ·{' '}
                {record.camps.map((camp) => t.factions[camp.factionId as keyof typeof t.factions]?.name ?? camp.factionId).join(' / ')}
              </span>
              <span className="label">
                {record.winner === null ? (
                  t.replay.draw
                ) : (
                  <>
                    <ColorDot colorIndex={record.camps[record.winner]?.colorIndex ?? 0} />{' '}
                    {fill(t.replay.winner, { name: record.camps[record.winner]?.name ?? '' })}
                  </>
                )}
              </span>
            </div>
            <div className="actions">
              <button className="chip" onClick={() => onPlay(record)}>
                {t.replay.play}
              </button>
              <button className="chip" onClick={() => onDelete(record.id)}>
                {t.replay.delete}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
