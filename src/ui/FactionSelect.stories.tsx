import type { Meta, StoryObj } from '@storybook/react-vite'
import { FactionSelect } from './FactionSelect'

const meta: Meta<typeof FactionSelect> = {
  component: FactionSelect,
  args: { value: 'swarm', disabled: false, label: 'Faction', onPick: () => {} },
}

export default meta

export const Editable: StoryObj<typeof FactionSelect> = {}
export const ReadOnly: StoryObj<typeof FactionSelect> = { args: { disabled: true } }
