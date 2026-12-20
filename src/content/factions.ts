import { ABILITIES, type AbilityId, type PassiveModifiers } from './abilities'

export type { AbilityId } from './abilities'

export interface FactionDef {
  id: string
  // The passive signature ability first, then the actives unlocked at Palier 2 and Palier 3.
  abilities: readonly AbilityId[]
}

export const FACTIONS = [
  { id: 'aerians', abilities: ['high-altitude', 'air-strike', 'tailwind'] },
  { id: 'artillerists', abilities: ['long-barrel', 'barrage', 'orbital-strike'] },
  { id: 'guardians', abilities: ['zone-shield', 'shield-surge', 'bulwark'] },
  { id: 'illusionists', abilities: ['mirage', 'mirror-image', 'phantom-legion'] },
  { id: 'burrowers', abilities: ['ambush', 'tremor', 'earthquake'] },
  { id: 'swarm', abilities: ['regeneration', 'brood', 'molt'] },
] as const satisfies readonly FactionDef[]

export type FactionId = (typeof FACTIONS)[number]['id']

export const DEFAULT_FACTION_ID: FactionId = 'aerians'

export const isFactionId = (value: unknown): value is FactionId => FACTIONS.some((faction) => faction.id === value)

export const findFaction = (id: string) => FACTIONS.find((faction) => faction.id === id) ?? FACTIONS[0]

// The two active abilities of a Faction, in unlock order; their index is their cooldown slot.
export const activeAbilitiesOf = (factionId: string): readonly AbilityId[] =>
  findFaction(factionId).abilities.filter((id) => ABILITIES[id].target !== null)

export const ACTIVE_SLOTS = 2

const NO_MODIFIERS: PassiveModifiers = {}

const PASSIVES = new Map<string, PassiveModifiers>(
  FACTIONS.map((faction) => [faction.id, Object.assign({}, ...faction.abilities.map((id) => ABILITIES[id].passive)) as PassiveModifiers]),
)

export const passivesOf = (factionId: string): PassiveModifiers => PASSIVES.get(factionId) ?? NO_MODIFIERS
