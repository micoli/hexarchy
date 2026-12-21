import { BUILDABLE_IDS, BUILDINGS, type BuildingId } from '../content/buildings'
import { useI18n } from '../i18n/language'
import { Cost } from './Cost'

interface BuildMenuProps {
  ore: number
  crystal: number
  factionId: string
  tier: number
  placing: BuildingId | null
  onBuild(building: BuildingId): void
  onCancel(): void
}

export const BuildMenu = ({ ore, crystal, factionId, tier, placing, onBuild, onCancel }: BuildMenuProps) => {
  const { t } = useI18n()
  return (
    <section className="panel build-menu">
      <h2>{t.hud.build.title}</h2>
      <ul>
        {BUILDABLE_IDS.filter((id) => BUILDINGS[id].faction === null || BUILDINGS[id].faction === factionId).map((id) => {
          const def = BUILDINGS[id]
          const affordable = ore >= def.ore && crystal >= def.crystal && tier >= def.tier
          const active = placing === id
          return (
            <li key={id}>
              <button
                className={active ? 'action active' : 'action'}
                disabled={!affordable && !active}
                onClick={() => (active ? onCancel() : onBuild(id))}
              >
                <span>{t.buildings[id]}</span>
                <Cost ore={def.ore} crystal={def.crystal} />
              </button>
            </li>
          )
        })}
      </ul>
      {placing && <p className="hint">{t.hud.build.placing}</p>}
    </section>
  )
}
