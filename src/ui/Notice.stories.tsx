import type { Meta, StoryObj } from '@storybook/react-vite'
import { Notice } from './Notice'

const meta: Meta<typeof Notice> = { component: Notice }

export default meta

export const OutOfInfluence: StoryObj<typeof Notice> = { args: { reason: 'out-of-influence' } }
export const NotEnoughResources: StoryObj<typeof Notice> = { args: { reason: 'insufficient-resources' } }
