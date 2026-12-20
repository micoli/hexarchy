import type { Meta, StoryObj } from '@storybook/react-vite'
import { ColorDot } from './ColorDot'

const meta: Meta<typeof ColorDot> = { component: ColorDot, args: { colorIndex: 1 } }

export default meta

export const Default: StoryObj<typeof ColorDot> = {}
