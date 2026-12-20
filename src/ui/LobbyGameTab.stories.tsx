import type { Meta, StoryObj } from '@storybook/react-vite'
import { LobbyGameTab } from './LobbyGameTab'
import { sampleSettings } from './storyData'

const meta: Meta<typeof LobbyGameTab> = {
  component: LobbyGameTab,
  args: { settings: sampleSettings, editable: true, onConfigure: () => {} },
}

export default meta

export const AsHost: StoryObj<typeof LobbyGameTab> = {}
export const AsGuest: StoryObj<typeof LobbyGameTab> = { args: { editable: false } }
