import type { Meta, StoryObj } from '@storybook/react-vite'
import { AbilityBar } from './AbilityBar'

const meta: Meta<typeof AbilityBar> = {
  component: AbilityBar,
  args: { factionId: 'artillerists', crystal: 200, tier: 3, cooldowns: [0, 0], armed: null, onArm: () => {} },
}

export default meta

export const Ready: StoryObj<typeof AbilityBar> = {}
export const Recharging: StoryObj<typeof AbilityBar> = { args: { cooldowns: [180, 0] } }
export const Armed: StoryObj<typeof AbilityBar> = { args: { armed: 'barrage' } }
export const LockedByTier: StoryObj<typeof AbilityBar> = { args: { tier: 1 } }
export const NotEnoughCrystal: StoryObj<typeof AbilityBar> = { args: { crystal: 10 } }
export const Illusionists: StoryObj<typeof AbilityBar> = { args: { factionId: 'illusionists' } }
