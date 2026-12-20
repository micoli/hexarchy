import type { Meta, StoryObj } from '@storybook/react-vite'
import { LobbyTabBar } from './LobbyTabBar'

const meta: Meta<typeof LobbyTabBar> = { component: LobbyTabBar, args: { active: 'players', onSelect: () => {} } }

export default meta

export const Players: StoryObj<typeof LobbyTabBar> = {}
export const Game: StoryObj<typeof LobbyTabBar> = { args: { active: 'game' } }
