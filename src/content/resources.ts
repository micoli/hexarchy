export type ResourceId = 'ore' | 'crystal'

export const RESOURCE_IDS: readonly ResourceId[] = ['ore', 'crystal']

export const DEPOSIT_BASE_AMOUNT: Record<ResourceId, number> = { ore: 1500, crystal: 600 }

export const CENTRAL_CRYSTAL_AMOUNT = 1200
