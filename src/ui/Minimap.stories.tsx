import type { Meta, StoryObj } from '@storybook/react-vite'
import { Minimap } from './Minimap'
import { sampleCampColors, sampleMap, sampleMinimap } from './storyData'

const meta: Meta<typeof Minimap> = {
  component: Minimap,
  args: { map: sampleMap(), data: sampleMinimap, campColors: sampleCampColors, onFocus: () => {} },
}

export default meta

export const WholeMap: StoryObj<typeof Minimap> = {}
export const WithFog: StoryObj<typeof Minimap> = {
  args: {
    data: {
      ...sampleMinimap,
      visible: Uint8Array.from({ length: 26 * 26 }, (_, index) => (index % 26 < 10 && Math.floor(index / 26) < 10 ? 1 : 0)),
      explored: Uint8Array.from({ length: 26 * 26 }, (_, index) => (index % 26 < 15 && Math.floor(index / 26) < 14 ? 1 : 0)),
    },
  },
}
