import type { Meta, StoryObj } from '@storybook/react-vite'
import { ColorSwatches } from './ColorSwatches'

const meta: Meta<typeof ColorSwatches> = {
  component: ColorSwatches,
  args: { value: 1, taken: [0, 2], disabled: false, label: 'Couleur', onPick: () => {} },
}

export default meta

export const Editable: StoryObj<typeof ColorSwatches> = {}
export const ReadOnly: StoryObj<typeof ColorSwatches> = { args: { disabled: true } }
