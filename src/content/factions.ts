export interface FactionDef {
  id: string
  // Signature abilities arrive with milestone 4 and later; the roster only needs the names for now.
  abilities: readonly string[]
}

export const FACTIONS = [
  { id: 'aerians', abilities: [] },
  { id: 'artillerists', abilities: [] },
  { id: 'guardians', abilities: [] },
  { id: 'illusionists', abilities: [] },
  { id: 'burrowers', abilities: [] },
  { id: 'swarm', abilities: [] },
] as const satisfies readonly FactionDef[]

export type FactionId = (typeof FACTIONS)[number]['id']

export const DEFAULT_FACTION_ID: FactionId = 'aerians'

export const isFactionId = (value: unknown): value is FactionId => FACTIONS.some((faction) => faction.id === value)
