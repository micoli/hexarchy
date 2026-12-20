import type { Meta, StoryObj } from '@storybook/react-vite'
import { OutcomePanel } from './OutcomePanel'
import { sampleOutcome } from './storyData'

const camps = [
  { camp: 0, name: 'Olivier', colorIndex: 0 },
  { camp: 1, name: 'Bot 1', colorIndex: 1 },
]

const meta: Meta<typeof OutcomePanel> = {
  component: OutcomePanel,
  args: { outcome: sampleOutcome, camps, selfCamp: 0, onClose: () => {} },
}

export default meta

export const Victory: StoryObj<typeof OutcomePanel> = {}
export const Defeat: StoryObj<typeof OutcomePanel> = { args: { selfCamp: 1 } }
export const Elimination: StoryObj<typeof OutcomePanel> = { args: { outcome: { ...sampleOutcome, reason: 'elimination' } } }
export const Draw: StoryObj<typeof OutcomePanel> = { args: { outcome: { ...sampleOutcome, winner: null } } }
export const Spectating: StoryObj<typeof OutcomePanel> = { args: { selfCamp: null } }
