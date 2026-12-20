import type { Meta, StoryObj } from '@storybook/react-vite'
import { RosterPanel } from './RosterPanel'
import { samplePlayers } from './storyData'

const meta: Meta<typeof RosterPanel> = { component: RosterPanel, args: { players: samplePlayers, selfId: 'player-1' } }

export default meta

export const Default: StoryObj<typeof RosterPanel> = {}
export const WithAwayAndBot: StoryObj<typeof RosterPanel> = {
  args: {
    players: [
      samplePlayers[0]!,
      { ...samplePlayers[1]!, presence: 'away' },
      { ...samplePlayers[2]!, id: 'player-3', name: 'Chloé', isBot: false, controller: 'bot', presence: 'away' },
      { ...samplePlayers[2]!, id: 'player-4', name: 'Dan', isBot: false, eliminated: true },
    ],
  },
}
