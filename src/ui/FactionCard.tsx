import type { FactionId } from '../content/factions'
import { useI18n } from '../i18n/language'

export const FactionCard = ({ factionId, abilities }: { factionId: FactionId; abilities: readonly string[] }) => {
  const { t } = useI18n()
  const text = t.factions[factionId]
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
            <li key={ability}>{ability}</li>
          ))}
        </ul>
      )}
    </article>
  )
}
