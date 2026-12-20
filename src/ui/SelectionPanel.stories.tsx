import type { Meta, StoryObj } from '@storybook/react-vite'
import { SelectionPanel } from './SelectionPanel'

const meta: Meta<typeof SelectionPanel> = { component: SelectionPanel }

export default meta

export const Workers: StoryObj<typeof SelectionPanel> = { args: { units: [{ kind: 'worker', count: 3 }] } }
export const Mixed: StoryObj<typeof SelectionPanel> = {
  args: {
    units: [
      { kind: 'infantry', count: 4 },
      { kind: 'shooter', count: 2 },
    ],
  },
}
export const Nothing: StoryObj<typeof SelectionPanel> = { args: { units: [] } }
