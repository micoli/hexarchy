import type { Meta, StoryObj } from '@storybook/react-vite'
import { SelectionPanel } from './SelectionPanel'
import { sampleSelectedUnits } from './storyData'

const meta: Meta<typeof SelectionPanel> = {
  component: SelectionPanel,
  args: { onStop: () => {}, onStance: () => {}, onAttackMove: () => {} },
}

export default meta

export const Workers: StoryObj<typeof SelectionPanel> = {
  args: {
    units: [1, 2, 3].map((id) => ({
      id,
      camp: 0,
      kind: 'worker' as const,
      hp: 40,
      shield: 0,
      stance: 'aggressive' as const,
      burrowed: false,
    })),
  },
}
export const ShieldedSquad: StoryObj<typeof SelectionPanel> = { args: { units: sampleSelectedUnits } }
export const Defensive: StoryObj<typeof SelectionPanel> = {
  args: { units: sampleSelectedUnits.map((unit) => ({ ...unit, stance: 'defensive' as const })) },
}
export const AttackMoveArmed: StoryObj<typeof SelectionPanel> = { args: { units: sampleSelectedUnits, attackMoveArmed: true } }
export const Nothing: StoryObj<typeof SelectionPanel> = { args: { units: [] } }
