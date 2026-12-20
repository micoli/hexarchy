import type { Meta, StoryObj } from '@storybook/react-vite'
import { HomeScreen } from './HomeScreen'

const meta: Meta<typeof HomeScreen> = {
  component: HomeScreen,
  args: {
    name: 'Olivier',
    invalidJoin: false,
    resumable: null,
    onNameChange: () => {},
    onCreate: () => {},
    onJoin: () => {},
    onResume: () => {},
  },
}

export default meta

export const Default: StoryObj<typeof HomeScreen> = {}
export const WithSavedGame: StoryObj<typeof HomeScreen> = { args: { resumable: { code: 'VTEVQ' } } }
export const InvalidCode: StoryObj<typeof HomeScreen> = { args: { invalidJoin: true } }
