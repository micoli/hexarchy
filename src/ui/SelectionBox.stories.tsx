import type { Meta, StoryObj } from '@storybook/react-vite'
import { SelectionBox } from './SelectionBox'

const meta: Meta<typeof SelectionBox> = { component: SelectionBox }

export default meta

export const Dragging: StoryObj<typeof SelectionBox> = { args: { rect: { x: 40, y: 40, width: 160, height: 90 } } }
