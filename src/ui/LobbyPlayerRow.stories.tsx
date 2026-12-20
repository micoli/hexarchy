import type { Meta, StoryObj } from '@storybook/react-vite'
import { LobbyPlayerRow } from './LobbyPlayerRow'
import { noopLobbyActions, samplePlayers } from './storyData'

const meta: Meta<typeof LobbyPlayerRow> = {
  component: LobbyPlayerRow,
  decorators: [
    (Story) => (
      <ul className="player-list">
        <Story />
      </ul>
    ),
  ],
  args: { player: samplePlayers[1]!, isSelf: true, viewerIsHost: false, takenColors: [0, 1, 2], actions: noopLobbyActions },
}

export default meta

export const Self: StoryObj<typeof LobbyPlayerRow> = {}
export const OtherPlayer: StoryObj<typeof LobbyPlayerRow> = { args: { isSelf: false } }
export const BotSeenByHost: StoryObj<typeof LobbyPlayerRow> = { args: { player: samplePlayers[2]!, isSelf: false, viewerIsHost: true } }
export const Away: StoryObj<typeof LobbyPlayerRow> = { args: { player: { ...samplePlayers[1]!, presence: 'away' }, isSelf: false } }
