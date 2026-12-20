import type { Meta, StoryObj } from '@storybook/react-vite'
import { InviteDialog } from './InviteDialog'

const meta: Meta<typeof InviteDialog> = {
  component: InviteDialog,
  args: { code: 'VTEVQ', link: 'https://example.org/hexarchy/?join=VTEVQ', onClose: () => {} },
}

export default meta

export const Default: StoryObj<typeof InviteDialog> = {}
