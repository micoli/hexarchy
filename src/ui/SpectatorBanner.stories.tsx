import type { Meta, StoryObj } from '@storybook/react-vite'
import { SpectatorBanner } from './SpectatorBanner'

const meta: Meta<typeof SpectatorBanner> = { component: SpectatorBanner, args: { eliminated: false } }

export default meta

export const Waiting: StoryObj<typeof SpectatorBanner> = {}
export const Eliminated: StoryObj<typeof SpectatorBanner> = { args: { eliminated: true } }
