import type { Meta, StoryObj } from '@storybook/react-vite'
import { Hud } from './Hud'

const meta: Meta<typeof Hud> = {
  component: Hud,
  args: { tick: 1234, seed: 20260101, bodyId: 'cinder-moon', unitCount: 6, selectedCount: 2, onRotate: () => {} },
}

export default meta

export const Default: StoryObj<typeof Hud> = {}

export const NothingSelected: StoryObj<typeof Hud> = { args: { selectedCount: 0 } }
