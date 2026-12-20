import type { Meta, StoryObj } from '@storybook/react-vite'
import { NameField } from './NameField'

const meta: Meta<typeof NameField> = { component: NameField, args: { value: 'Olivier', onChange: () => {} } }

export default meta

export const Filled: StoryObj<typeof NameField> = {}
export const Empty: StoryObj<typeof NameField> = { args: { value: '' } }
