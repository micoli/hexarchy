import type { Meta, StoryObj } from '@storybook/react-vite'
import { Select } from './Select'

const meta: Meta<typeof Select<string>> = {
  component: Select,
  args: {
    label: 'Choix',
    value: 'b',
    options: [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Bravo' },
      { value: 'c', label: 'Charlie' },
    ],
    onPick: () => {},
  },
}

export default meta

export const Default: StoryObj<typeof Select<string>> = {}
export const Disabled: StoryObj<typeof Select<string>> = { args: { disabled: true } }
