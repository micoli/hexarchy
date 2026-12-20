import { BUILDABLE_IDS, BUILDINGS, type BuildingId } from '../content/buildings'
import { useI18n } from '../i18n/language'

interface BuildMenuProps {
  ore: number
  crystal: number
  placing: BuildingId | null
  onBuild(building: BuildingId): void
  onCancel(): void
}

export const BuildMenu = ({ ore, crystal, placing, onBuild, onCancel }: BuildMenuProps) => {
  const { t } = useI18n()
  return (
    <section className="panel build-menu">
      <h2>{t.hud.build.title}</h2>
      <ul>
        {BUILDABLE_IDS.map((id) => {
          const def = BUILDINGS[id]
          const affordable = ore >= def.ore && crystal >= def.crystal
          const active = placing === id
          return (
            <li key={id}>
              <button
                className={active ? 'action active' : 'action'}
                disabled={!affordable && !active}
                onClick={() => (active ? onCancel() : onBuild(id))}
              >
                <span>{t.buildings[id]}</span>
                <span className="cost">{def.ore}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {placing && <p className="hint">{t.hud.build.placing}</p>}
    </section>
  )
}
