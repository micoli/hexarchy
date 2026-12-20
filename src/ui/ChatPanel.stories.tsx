import type { Meta, StoryObj } from '@storybook/react-vite'
import { ChatPanel } from './ChatPanel'
import { sampleRoom } from './storyData'

const meta: Meta<typeof ChatPanel> = { component: ChatPanel, args: { messages: sampleRoom.chat, onSend: () => {} } }

export default meta

export const Default: StoryObj<typeof ChatPanel> = {}
export const Empty: StoryObj<typeof ChatPanel> = { args: { messages: [] } }
export const WithSpectatorMessage: StoryObj<typeof ChatPanel> = {
  args: { messages: [...sampleRoom.chat, { id: 2, from: 'player-2', name: 'Bruno', text: 'Belle attaque', channel: 'spectators' }] },
}
