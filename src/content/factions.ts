export type AbilityId = 'zone-shield'

export interface FactionDef {
  id: string
  // Only the passive signature ability of the first Faction exists for now; the others stay empty entries.
  abilities: readonly AbilityId[]
}

export const FACTIONS = [
  { id: 'aerians', abilities: [] },
  { id: 'artillerists', abilities: [] },
  { id: 'guardians', abilities: ['zone-shield'] },
  { id: 'illusionists', abilities: [] },
  { id: 'burrowers', abilities: [] },
  { id: 'swarm', abilities: [] },
] as const satisfies readonly FactionDef[]

export type FactionId = (typeof FACTIONS)[number]['id']

export const DEFAULT_FACTION_ID: FactionId = 'aerians'

export const isFactionId = (value: unknown): value is FactionId => FACTIONS.some((faction) => faction.id === value)
