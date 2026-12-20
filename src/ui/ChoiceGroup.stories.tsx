import type { Meta, StoryObj } from '@storybook/react-vite'
import { ChoiceGroup } from './ChoiceGroup'

const meta: Meta<typeof ChoiceGroup<number>> = {
  component: ChoiceGroup,
  args: {
    label: 'Durée de partie',
    value: 10,
    disabled: false,
    options: [5, 10, 20, 40].map((value) => ({ value, label: `${value} min` })),
    onPick: () => {},
  },
}

export default meta

export const Editable: StoryObj<typeof ChoiceGroup<number>> = {}
export const ReadOnly: StoryObj<typeof ChoiceGroup<number>> = { args: { disabled: true } }
