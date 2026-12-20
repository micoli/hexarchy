import type { Meta, StoryObj } from '@storybook/react-vite'
import { StanceToggle } from './StanceToggle'

const meta: Meta<typeof StanceToggle> = { component: StanceToggle, args: { stance: 'aggressive', onChange: () => {} } }

export default meta

export const Aggressive: StoryObj<typeof StanceToggle> = {}
export const Defensive: StoryObj<typeof StanceToggle> = { args: { stance: 'defensive' } }
export const Mixed: StoryObj<typeof StanceToggle> = { args: { stance: null } }
