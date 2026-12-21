import { ABILITIES } from '../content/abilities'
import { BUILDINGS } from '../content/buildings'
import type { AbilityId, FactionId } from '../content/factions'
import { UNITS } from '../content/units'
import { fill } from '../i18n/format'
import { useI18n } from '../i18n/language'
import { Cost } from './Cost'

export const FactionCard = ({ factionId, abilities }: { factionId: FactionId; abilities: readonly AbilityId[] }) => {
  const { t } = useI18n()
  const text = t.factions[factionId]
  const units = Object.values(UNITS).filter((unit) => unit.faction === factionId)
  const buildings = Object.values(BUILDINGS).filter((building) => building.faction === factionId)
  return (
    <article className="faction-card">
      <h3>{text.name}</h3>
      <p>{text.summary}</p>
      <span className="label">{t.lobby.preview.abilities}</span>
      {abilities.length === 0 ? (
        <p className="hint">{t.lobby.preview.none}</p>
      ) : (
        <ul>
          {abilities.map((ability) => (
            <li key={ability}>
              <strong>{t.abilities[ability].name}</strong>
              <span className="label">
                {' '}
                {ABILITIES[ability].target === null ? (
                  t.hud.abilities.passive
                ) : (
                  <>
                    {fill(t.hud.abilities.locked, { tier: ABILITIES[ability].tier })} · <Cost crystal={ABILITIES[ability].crystal} /> ·{' '}
                    {fill(t.hud.abilities.cooldown, { seconds: ABILITIES[ability].cooldownTicks / 10 })}
                  </>
                )}
              </span>
              <p className="hint">{t.abilities[ability].description}</p>
            </li>
          ))}
        </ul>
      )}
      {units.length > 0 && (
        <p className="hint">
          {t.lobby.preview.uniqueUnits} : {units.map((unit) => t.units[unit.id]).join(', ')}
        </p>
      )}
      {buildings.length > 0 && (
        <p className="hint">
          {t.lobby.preview.specialBuildings} : {buildings.map((building) => t.buildings[building.id]).join(', ')}
        </p>
      )}
    </article>
  )
}
