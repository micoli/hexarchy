import type { Meta, StoryObj } from '@storybook/react-vite'
import { BuildMenu } from './BuildMenu'

const meta: Meta<typeof BuildMenu> = {
  component: BuildMenu,
  args: { ore: 420, crystal: 0, factionId: 'guardians', tier: 1, placing: null, onBuild: () => {}, onCancel: () => {} },
}

export default meta

export const Default: StoryObj<typeof BuildMenu> = {}
export const PlacingBarracks: StoryObj<typeof BuildMenu> = { args: { placing: 'barracks' } }
export const ShortOnOre: StoryObj<typeof BuildMenu> = { args: { ore: 90 } }
export const OtherFaction: StoryObj<typeof BuildMenu> = { args: { factionId: 'swarm' } }
