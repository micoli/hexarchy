import type { Meta, StoryObj } from '@storybook/react-vite'
import { ShareLink } from './ShareLink'

const meta: Meta<typeof ShareLink> = {
  component: ShareLink,
  args: { label: 'Lien', value: 'https://example.org/hexarchy/?join=VTEVQ', qrLabel: 'QR code' },
}

export default meta

export const Default: StoryObj<typeof ShareLink> = {}
