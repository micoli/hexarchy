import type { Meta, StoryObj } from '@storybook/react-vite'
import { ConnectionOverlay } from './ConnectionOverlay'

const meta: Meta<typeof ConnectionOverlay> = { component: ConnectionOverlay, args: { kind: 'hostAway', seconds: 42, onLeave: () => {} } }

export default meta

export const HostAway: StoryObj<typeof ConnectionOverlay> = {}
export const Replaced: StoryObj<typeof ConnectionOverlay> = { args: { kind: 'replaced' } }
