import type { Meta, StoryObj } from '@storybook/react-vite'
import { SegmentBar } from './SegmentBar'

const meta: Meta<typeof SegmentBar> = { component: SegmentBar, args: { value: 6, total: 10 } }

export default meta

export const Half: StoryObj<typeof SegmentBar> = {}
export const Empty: StoryObj<typeof SegmentBar> = { args: { value: 0 } }
export const Full: StoryObj<typeof SegmentBar> = { args: { value: 10 } }
