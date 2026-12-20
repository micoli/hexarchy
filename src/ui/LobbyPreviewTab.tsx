import { FACTIONS } from '../content/factions'
import { FactionCard } from './FactionCard'

export const LobbyPreviewTab = () => (
  <div className="faction-grid">
    {FACTIONS.map(({ id, abilities }) => (
      <FactionCard key={id} factionId={id} abilities={abilities} />
    ))}
  </div>
)
