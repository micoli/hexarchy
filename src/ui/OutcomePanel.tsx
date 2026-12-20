import { fill } from '../i18n/format'
import { useI18n } from '../i18n/language'
import type { Outcome } from '../shared/snapshot'
import { ColorDot } from './ColorDot'
import { Dialog } from './Dialog'

export interface OutcomeCamp {
  camp: number
  name: string
  colorIndex: number
}

interface OutcomePanelProps {
  outcome: Outcome
  camps: OutcomeCamp[]
  // The Camp of the local player, or null for a Spectateur.
  selfCamp: number | null
  onClose(): void
}

export const OutcomePanel = ({ outcome, camps, selfCamp, onClose }: OutcomePanelProps) => {
  const { t } = useI18n()
  const nameOf = (camp: number) => camps.find((candidate) => candidate.camp === camp)?.name ?? `#${camp + 1}`
  const verdict =
    outcome.winner === null
      ? t.hud.outcome.draw
      : selfCamp === null
        ? t.hud.outcome.finished
        : outcome.winner === selfCamp
          ? t.hud.outcome.victory
          : t.hud.outcome.defeat
  return (
    <Dialog title={verdict} closeLabel={t.net.invite.close} onClose={onClose}>
      <p className="hint">
        {outcome.reason === 'elimination' ? t.hud.outcome.byElimination : t.hud.outcome.byPoints} ·{' '}
        {outcome.winner === null ? t.hud.outcome.nobody : fill(t.hud.outcome.winner, { name: nameOf(outcome.winner) })}
      </p>
      <table className="scores">
        <thead>
          <tr>
            <th>{t.hud.outcome.camp}</th>
            <th>{t.hud.outcome.crystal}</th>
            <th>{t.hud.outcome.territory}</th>
            <th>{t.hud.outcome.kills}</th>
            <th>{t.hud.outcome.buildings}</th>
            <th>{t.hud.outcome.points}</th>
          </tr>
        </thead>
        <tbody>
          {outcome.scores.map((line) => (
            <tr key={line.camp} className={line.camp === outcome.winner ? 'winner' : undefined}>
              <td>
                <ColorDot colorIndex={camps.find((candidate) => candidate.camp === line.camp)?.colorIndex ?? 0} /> {nameOf(line.camp)}
              </td>
              <td>{line.crystal}</td>
              <td>{line.territory}</td>
              <td>{line.kills}</td>
              <td>{line.buildings}</td>
              <td className="value big">{line.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Dialog>
  )
}
