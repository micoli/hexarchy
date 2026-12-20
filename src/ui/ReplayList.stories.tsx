import type { Meta, StoryObj } from '@storybook/react-vite'
import { ReplayList } from './ReplayList'
import { sampleReplay } from './storyData'

const meta: Meta<typeof ReplayList> = { component: ReplayList, args: { onPlay: () => {}, onDelete: () => {} } }

export default meta

export const Empty: StoryObj<typeof ReplayList> = { args: { replays: [] } }
export const Several: StoryObj<typeof ReplayList> = {
  args: {
    replays: [
      sampleReplay,
      { ...sampleReplay, id: 'b', bodyId: 'toxic-world', winner: null },
      { ...sampleReplay, id: 'c', bodyId: 'glacier-moon', winner: 1 },
    ],
  },
}
