import type { Meta, StoryObj } from '@storybook/react-vite'
import { LobbyModal } from './LobbyModal'
import { noopLobbyActions, sampleRoom } from './storyData'

const meta: Meta<typeof LobbyModal> = {
  component: LobbyModal,
  args: { room: sampleRoom, selfId: 'host', code: 'VTEVQ', actions: noopLobbyActions, onInvite: () => {}, onLeave: () => {} },
}

export default meta

export const AsHost: StoryObj<typeof LobbyModal> = {}
export const AsGuest: StoryObj<typeof LobbyModal> = { args: { selfId: 'player-1' } }
