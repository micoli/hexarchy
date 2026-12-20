import type { Meta, StoryObj } from '@storybook/react-vite'
import { ReplayBar } from './ReplayBar'

const status = { tick: 1240, endTick: 3000, speed: 1 as const, paused: false, finished: false, integrity: 'pending' as const }

const meta: Meta<typeof ReplayBar> = {
  component: ReplayBar,
  args: { status, onSpeed: () => {}, onTogglePause: () => {}, onExit: () => {} },
}

export default meta

export const Playing: StoryObj<typeof ReplayBar> = {}
export const FastForward: StoryObj<typeof ReplayBar> = { args: { status: { ...status, speed: 4 } } }
export const Paused: StoryObj<typeof ReplayBar> = { args: { status: { ...status, paused: true } } }
export const FinishedVerified: StoryObj<typeof ReplayBar> = {
  args: { status: { ...status, tick: 3000, finished: true, integrity: 'match' } },
}
export const FinishedDrifted: StoryObj<typeof ReplayBar> = {
  args: { status: { ...status, tick: 3000, finished: true, integrity: 'drift' } },
}
