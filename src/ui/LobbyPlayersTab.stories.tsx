import type { Meta, StoryObj } from '@storybook/react-vite'
import { LobbyPlayersTab } from './LobbyPlayersTab'
import { noopLobbyActions, samplePlayers } from './storyData'

const meta: Meta<typeof LobbyPlayersTab> = {
  component: LobbyPlayersTab,
  args: { players: samplePlayers, selfId: 'host', maxCamps: 4, actions: noopLobbyActions },
}

export default meta

export const AsHost: StoryObj<typeof LobbyPlayersTab> = {}
export const AsGuest: StoryObj<typeof LobbyPlayersTab> = { args: { selfId: 'player-1' } }
export const Full: StoryObj<typeof LobbyPlayersTab> = { args: { maxCamps: 3 } }
