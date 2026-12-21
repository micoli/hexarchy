import type { Meta, StoryObj } from '@storybook/react-vite'
import { HelpDialog } from './HelpDialog'

const meta: Meta<typeof HelpDialog> = { component: HelpDialog, args: { onClose: () => {} } }

export default meta

export const Default: StoryObj<typeof HelpDialog> = {}
