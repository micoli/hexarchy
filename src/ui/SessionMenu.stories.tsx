import type { Meta, StoryObj } from '@storybook/react-vite'
import { SessionMenu } from './SessionMenu'

const meta: Meta<typeof SessionMenu> = {
  component: SessionMenu,
  args: { canReturnToLobby: false, onInvite: () => {}, onResumeLink: () => {}, onBackToLobby: () => {}, onLeave: () => {} },
}

export default meta

export const Guest: StoryObj<typeof SessionMenu> = {}
export const Host: StoryObj<typeof SessionMenu> = { args: { canReturnToLobby: true } }
