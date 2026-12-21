import { BUILDINGS } from '../content/buildings'
import { UNITS, type UnitId } from '../content/units'
import type { SelectedUnit } from '../game/hudStore'
import { useI18n } from '../i18n/language'
import type { BuildingSnapshot } from '../shared/snapshot'
import { cssHex } from './campCss'
import { SegmentBar } from './SegmentBar'
import { StatGauge } from './StatGauge'

interface InspectPanelProps {
  units: SelectedUnit[]
  building: BuildingSnapshot | null
  campNames: string[]
  campColors: number[]
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

export const InspectPanel = ({ units, building, campNames, campColors }: InspectPanelProps) => {
  const { t } = useI18n()
  const camps = building ? [building.camp] : [...new Set(units.map((unit) => unit.camp))]
  if (camps.length === 0) return null

  const counts = new Map<UnitId, number>()
  for (const { kind } of units) counts.set(kind, (counts.get(kind) ?? 0) + 1)
  const stances = [...new Set(units.filter(({ kind }) => UNITS[kind].attack !== null).map(({ stance }) => stance))]
  const def = building ? BUILDINGS[building.kind] : null
  const maxHp = def ? def.hp : sum(units.map(({ kind }) => UNITS[kind].hp))
  const maxShield = def ? def.shield : sum(units.map(({ kind }) => UNITS[kind].shield))
  const hp = building ? building.hp : sum(units.map((unit) => unit.hp))
  const shield = building ? building.shield : sum(units.map((unit) => unit.shield))
  const head = building?.queue[0]

  return (
    <section className="panel selection">
      <h2>{building ? t.buildings[building.kind] : t.hud.selection.title}</h2>
      {camps.map((camp) => (
        <p key={camp} className="value" style={campColors[camp] === undefined ? undefined : { color: cssHex(campColors[camp]) }}>
          {campNames[camp]}
        </p>
      ))}
      <ul>
        {[...counts].map(([kind, count]) => (
          <li key={kind}>
            <span className="value big">{count}</span> {t.units[kind]}
          </li>
        ))}
      </ul>
      <StatGauge label={t.hud.selection.hp} value={hp} total={maxHp} />
      {maxShield > 0 && <StatGauge label={t.hud.selection.shield} value={shield} total={maxShield} tone="shield" />}
      {stances.length > 0 && (
        <p className="hint">
          {t.hud.selection.stance} : {stances.map((stance) => t.hud.selection[stance]).join(', ')}
        </p>
      )}
      {def && building && !building.complete && (
        <>
          <p className="hint">{t.hud.production.underConstruction}</p>
          <SegmentBar value={building.buildProgress} total={def.buildTicks} segments={12} />
        </>
      )}
      {building?.complete && head && (
        <>
          <p className="hint">
            {t.hud.production.queue} : {building.queue.map((unit) => t.units[unit]).join(', ')}
          </p>
          <SegmentBar value={building.produceProgress} total={UNITS[head].produceTicks} segments={12} />
        </>
      )}
    </section>
  )
}
