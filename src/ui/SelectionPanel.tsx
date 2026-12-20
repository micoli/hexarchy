import type { AbilityId } from '../content/abilities'
import { UNITS, type UnitId } from '../content/units'
import type { SelectedUnit } from '../game/hudStore'
import { useI18n } from '../i18n/language'
import type { CampSnapshot } from '../shared/snapshot'
import { AbilityBar } from './AbilityBar'
import { StanceToggle } from './StanceToggle'
import { StatGauge } from './StatGauge'

interface SelectionPanelProps {
  units: SelectedUnit[]
  attackMoveArmed?: boolean
  onStop?(): void
  onStance?(stance: 'aggressive' | 'defensive'): void
  onAttackMove?(): void
  camp?: CampSnapshot | null
  armedAbility?: AbilityId | null
  onAbility?(slot: number): void
  onBurrow?(burrowed: boolean): void
}

const total = (units: SelectedUnit[], pick: (def: (typeof UNITS)[UnitId]) => number) =>
  units.reduce((sum, unit) => sum + pick(UNITS[unit.kind]), 0)

export const SelectionPanel = ({
  units,
  attackMoveArmed = false,
  onStop,
  onStance,
  onAttackMove,
  camp = null,
  armedAbility = null,
  onAbility,
  onBurrow,
}: SelectionPanelProps) => {
  const { t } = useI18n()
  const hasWorker = units.some(({ kind }) => kind === 'worker')
  const fighters = units.filter(({ kind }) => UNITS[kind].attack !== null)
  const counts = new Map<UnitId, number>()
  for (const { kind } of units) counts.set(kind, (counts.get(kind) ?? 0) + 1)
  const maxShield = total(units, (def) => def.shield)
  const diggers = units.filter(({ kind }) => UNITS[kind].burrow !== null)
  const stances = new Set(fighters.map(({ stance }) => stance))

  return (
    <section className="panel selection">
      <h2>{t.hud.selection.title}</h2>
      {units.length === 0 && <p className="hint">{t.hud.selection.none}</p>}
      <ul>
        {[...counts].map(([kind, count]) => (
          <li key={kind}>
            <span className="value big">{count}</span> {t.units[kind]}
          </li>
        ))}
      </ul>
      {units.length > 0 && (
        <StatGauge label={t.hud.selection.hp} value={units.reduce((sum, unit) => sum + unit.hp, 0)} total={total(units, (def) => def.hp)} />
      )}
      {maxShield > 0 && (
        <StatGauge
          label={t.hud.selection.shield}
          value={units.reduce((sum, unit) => sum + unit.shield, 0)}
          total={maxShield}
          tone="shield"
        />
      )}
      {fighters.length > 0 && (
        <>
          <StanceToggle stance={stances.size === 1 ? [...stances][0]! : null} onChange={(stance) => onStance?.(stance)} />
          <div className="actions">
            <button className={attackMoveArmed ? 'chip active' : 'chip'} onClick={onAttackMove}>
              {t.hud.selection.attackMove}
            </button>
            <button className="chip" onClick={onStop}>
              {t.hud.selection.stop}
            </button>
          </div>
        </>
      )}
      {diggers.length > 0 && (
        <div className="actions">
          <button className="chip" onClick={() => onBurrow?.(!diggers.every((unit) => unit.burrowed))}>
            {diggers.every((unit) => unit.burrowed) ? t.hud.burrow.surface : t.hud.burrow.dig}
          </button>
          <span className="hint">{t.hud.burrow.hint}</span>
        </div>
      )}
      {camp && (
        <AbilityBar
          factionId={camp.factionId}
          crystal={camp.crystal}
          tier={camp.tier}
          cooldowns={camp.abilityCooldowns}
          armed={armedAbility}
          onArm={(slot) => onAbility?.(slot)}
        />
      )}
      {hasWorker && <p className="hint">{t.hud.selection.workerHint}</p>}
    </section>
  )
}
