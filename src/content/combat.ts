export type DamageType = 'kinetic' | 'energy' | 'explosive'
export type ArmorClass = 'light' | 'heavy' | 'shield'
export type Layer = 'ground' | 'air' | 'underground'
export type Stance = 'aggressive' | 'defensive'

export const DAMAGE_TYPES: readonly DamageType[] = ['kinetic', 'energy', 'explosive']
export const ARMOR_CLASSES: readonly ArmorClass[] = ['light', 'heavy', 'shield']

// Percent of the base damage dealt by a Type de dégâts to a Classe d'armure. A Bouclier is weak to kinetic and strong against explosive.
export const DAMAGE_MULTIPLIERS: Record<DamageType, Record<ArmorClass, number>> = {
  kinetic: { light: 125, heavy: 50, shield: 150 },
  energy: { light: 100, heavy: 125, shield: 100 },
  explosive: { light: 100, heavy: 150, shield: 50 },
}

export const SCORE_WEIGHTS = { crystal: 40, territory: 30, kills: 20, buildings: 10 } as const

export const COMBAT_RULES = {
  shieldRegenDelayTicks: 50,
  // A unit with the aggressive Stance chases enemies up to this many Cases beyond its weapon range.
  acquireBonusRange: 3,
  acquireEveryTicks: 2,
  splashFalloffPercent: 50,
  minDamage: 1,
  shotFlashTicks: 3,
  // An Illusion lasts about 30 s; a detector this close, or the first hit it takes, unmasks it.
  illusionTicks: 300,
  // Any unit or building this close to a buried unit reveals it, whatever it is.
  burrowProximity: 1,
  hasteSpeedPercent: 100,
  blastVisibleTicks: 4,
  ambushWindowTicks: 30,
}
