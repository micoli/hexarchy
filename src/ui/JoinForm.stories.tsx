import type { Meta, StoryObj } from '@storybook/react-vite'
import { JoinForm } from './JoinForm'

const meta: Meta<typeof JoinForm> = { component: JoinForm, args: { invalid: false, onJoin: () => {} } }

export default meta

export const Default: StoryObj<typeof JoinForm> = {}
export const Invalid: StoryObj<typeof JoinForm> = { args: { invalid: true } }
