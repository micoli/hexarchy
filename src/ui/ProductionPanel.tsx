import { BUILDINGS } from '../content/buildings'
import { RULES } from '../content/rules'
import { UNITS, type UnitId } from '../content/units'
import { useI18n } from '../i18n/language'
import type { BuildingSnapshot, CampSnapshot } from '../shared/snapshot'
import { SegmentBar } from './SegmentBar'

interface ProductionPanelProps {
  building: BuildingSnapshot
  camp: CampSnapshot
  onProduce(unit: UnitId): void
}

export const ProductionPanel = ({ building, camp, onProduce }: ProductionPanelProps) => {
  const { t } = useI18n()
  const def = BUILDINGS[building.kind]
  const head = building.queue[0]
  const slots = Array.from({ length: RULES.productionQueueSize }, (_, i) => building.queue[i])

  return (
    <section className="panel production">
      <h2>{t.buildings[building.kind]}</h2>
      {!building.complete && (
        <>
          <p className="hint">{t.hud.production.underConstruction}</p>
          <SegmentBar value={building.buildProgress} total={def.buildTicks} segments={12} />
        </>
      )}
      {building.complete && def.produces.length > 0 && (
        <>
          <div className="queue">
            {slots.map((unit, i) => (
              <span key={i} className={unit ? 'slot filled' : 'slot'} title={unit ? t.units[unit] : t.hud.production.empty}>
                {unit ? t.units[unit].charAt(0) : ''}
              </span>
            ))}
          </div>
          <SegmentBar value={head ? building.produceProgress : 0} total={head ? UNITS[head].produceTicks : 1} segments={12} />
          <ul>
            {def.produces.map((unit) => {
              const blocked =
                building.queue.length >= RULES.productionQueueSize ||
                camp.ore < UNITS[unit].ore ||
                camp.crystal < UNITS[unit].crystal ||
                camp.population + UNITS[unit].population > camp.populationCap
              return (
                <li key={unit}>
                  <button className="action" disabled={blocked} onClick={() => onProduce(unit)}>
                    <span>
                      {t.hud.production.produce} · {t.units[unit]}
                    </span>
                    <span className="cost">{UNITS[unit].ore}</span>
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="hint">
            {t.hud.production.rally} : {building.rally ? `${building.rally.q},${building.rally.r}` : t.hud.production.noRally}
          </p>
          <p className="hint">{t.hud.production.rallyHint}</p>
        </>
      )}
    </section>
  )
}
