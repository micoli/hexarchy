import type { UnitCount } from '../game/hudStore'
import { useI18n } from '../i18n/language'

export const SelectionPanel = ({ units }: { units: UnitCount[] }) => {
  const { t } = useI18n()
  const hasWorker = units.some(({ kind }) => kind === 'worker')
  return (
    <section className="panel selection">
      <h2>{t.hud.selection.title}</h2>
      {units.length === 0 && <p className="hint">{t.hud.selection.none}</p>}
      <ul>
        {units.map(({ kind, count }) => (
          <li key={kind}>
            <span className="value">{count}</span> {t.units[kind]}
          </li>
        ))}
      </ul>
      {hasWorker && <p className="hint">{t.hud.selection.workerHint}</p>}
    </section>
  )
}
