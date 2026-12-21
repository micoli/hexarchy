import { BUILDINGS } from '../content/buildings'
import { UNITS } from '../content/units'
import { useI18n } from '../i18n/language'

export const ProductionChain = () => {
  const { t } = useI18n()
  const producers = Object.values(BUILDINGS).filter((building) => building.produces.length > 0)
  return (
    <ul className="production-chain">
      {producers.map((building) => (
        <li key={building.id}>
          <strong>{t.buildings[building.id]}</strong>
          {building.faction && <span className="label"> ({t.factions[building.faction].name})</span>}
          {' → '}
          {building.produces.map((unitId) => `${t.units[unitId]}${UNITS[unitId].elite ? ' ★' : ''}`).join(', ')}
        </li>
      ))}
    </ul>
  )
}
