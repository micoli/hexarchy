import type { ReactNode } from 'react'
import { BUILDINGS } from '../content/buildings'
import { RULES } from '../content/rules'
import { MAX_TIER, RESEARCH } from '../content/tech'
import { UNITS, type UnitId } from '../content/units'
import { fill } from '../i18n/format'
import { useI18n } from '../i18n/language'
import type { BuildingSnapshot, CampSnapshot } from '../shared/snapshot'
import { SegmentBar } from './SegmentBar'
import { StatGauge } from './StatGauge'

interface ProductionPanelProps {
  building: BuildingSnapshot
  camp: CampSnapshot
  onProduce(unit: UnitId): void
  onResearch?(): void
  children?: ReactNode
}

export const ProductionPanel = ({ building, camp, onProduce, onResearch, children }: ProductionPanelProps) => {
  const { t } = useI18n()
  const def = BUILDINGS[building.kind]
  const head = building.queue[0]
  const slots = Array.from({ length: RULES.productionQueueSize }, (_, i) => building.queue[i])
  const producible = def.produces.filter((unit) => UNITS[unit].faction === null || UNITS[unit].faction === camp.factionId)
  const nextTier = camp.tier + 1
  const research = nextTier <= MAX_TIER ? RESEARCH[nextTier as 2 | 3] : null
  const researching = camp.researchTier > 0

  return (
    <section className="panel production">
      <h2>{t.buildings[building.kind]}</h2>
      <StatGauge label={t.hud.selection.hp} value={building.hp} total={def.hp} />
      {def.shield > 0 && <StatGauge label={t.hud.selection.shield} value={building.shield} total={def.shield} tone="shield" />}
      {!building.complete && (
        <>
          <p className="hint">{t.hud.production.underConstruction}</p>
          <SegmentBar value={building.buildProgress} total={def.buildTicks} segments={12} />
        </>
      )}
      {building.complete && building.kind === 'hq' && (
        <div className="research">
          <span className="label">{t.hud.production.research}</span>
          {researching ? (
            <>
              <p className="hint">{fill(t.hud.production.researching, { tier: camp.researchTier })}</p>
              <SegmentBar value={camp.researchProgress} total={RESEARCH[camp.researchTier as 2 | 3].ticks} segments={12} />
            </>
          ) : research ? (
            <button className="action" disabled={camp.ore < research.ore || camp.crystal < research.crystal} onClick={onResearch}>
              <span>{fill(t.hud.production.researchTier, { tier: nextTier })}</span>
              <span className="cost">
                {research.ore} · {research.crystal}
              </span>
            </button>
          ) : (
            <p className="hint">{t.hud.production.maxTier}</p>
          )}
        </div>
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
            {producible.map((unit) => {
              const unitDef = UNITS[unit]
              const locked = unitDef.tier > camp.tier
              const eliteFull = unitDef.elite && camp.eliteCount >= RULES.eliteCap
              const blocked =
                locked ||
                eliteFull ||
                building.queue.length >= RULES.productionQueueSize ||
                camp.ore < unitDef.ore ||
                camp.crystal < unitDef.crystal ||
                camp.population + unitDef.population > camp.populationCap
              return (
                <li key={unit}>
                  <button className="action" disabled={blocked} onClick={() => onProduce(unit)}>
                    <span>
                      {t.hud.production.produce} · {t.units[unit]}
                      {unitDef.elite && <em className="tag"> {t.hud.production.elite}</em>}
                      {locked && <em className="tag"> {fill(t.hud.production.tierLocked, { tier: unitDef.tier })}</em>}
                    </span>
                    <span className="cost">{unitDef.crystal > 0 ? `${unitDef.ore} · ${unitDef.crystal}` : unitDef.ore}</span>
                  </button>
                </li>
              )
            })}
          </ul>
          {producible.some((unit) => UNITS[unit].elite) && (
            <p className="hint">{fill(t.hud.production.eliteCount, { count: camp.eliteCount, cap: RULES.eliteCap })}</p>
          )}
          <p className="hint">
            {t.hud.production.rally} : {building.rally ? `${building.rally.q},${building.rally.r}` : t.hud.production.noRally}
          </p>
          <p className="hint">{t.hud.production.rallyHint}</p>
        </>
      )}
      {children}
    </section>
  )
}
