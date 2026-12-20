import type { CelestialBodyDef } from '../content/celestialBodies'
import { terrainColor } from '../content/terrains'
import { useI18n } from '../i18n/language'
import { cssHex } from './campCss'

export const BodyCard = ({ body }: { body: CelestialBodyDef }) => {
  const { t } = useI18n()
  const biome = (id: CelestialBodyDef['dominant']) => (
    <span key={id} className="biome">
      <span className="color-dot" style={{ background: cssHex(terrainColor(id, body.palette)) }} />
      {t.biomes[id]}
    </span>
  )
  return (
    <article className="body-card">
      <h3>{t.bodies[body.id as keyof typeof t.bodies]}</h3>
      <span className="label">{t.bodyCard.dominant}</span>
      <p>{biome(body.dominant)}</p>
      <span className="label">{t.bodyCard.secondary}</span>
      <p>{body.secondary.map(({ terrain }) => biome(terrain))}</p>
      <span className="label">{t.bodyCard.hazard}</span>
      <p>
        <span className="color-dot" style={{ background: cssHex(body.hazard.color) }} />
        {t.hazards[body.hazard.id as keyof typeof t.hazards]}
      </p>
    </article>
  )
}
