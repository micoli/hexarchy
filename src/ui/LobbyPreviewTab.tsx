import { CELESTIAL_BODIES, findCelestialBody } from '../content/celestialBodies'
import { FACTIONS } from '../content/factions'
import { useI18n } from '../i18n/language'
import { BodyCard } from './BodyCard'
import { FactionCard } from './FactionCard'

export const LobbyPreviewTab = ({ bodyId = CELESTIAL_BODIES[0].id }: { bodyId?: string }) => {
  const { t } = useI18n()
  return (
    <>
      <h3>{t.bodyCard.bodiesTitle}</h3>
      <div className="faction-grid">
        <BodyCard body={findCelestialBody(bodyId)} />
      </div>
      <h3>{t.lobby.preview.title}</h3>
      <div className="faction-grid">
        {FACTIONS.map(({ id, abilities }) => (
          <FactionCard key={id} factionId={id} abilities={abilities} />
        ))}
      </div>
    </>
  )
}
