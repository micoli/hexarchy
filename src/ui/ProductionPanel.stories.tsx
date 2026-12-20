import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProductionPanel } from './ProductionPanel'
import { sampleBarracks, sampleCamp } from './storyData'

const meta: Meta<typeof ProductionPanel> = {
  component: ProductionPanel,
  args: { building: sampleBarracks, camp: sampleCamp, onProduce: () => {} },
}

export default meta

export const Producing: StoryObj<typeof ProductionPanel> = {}
export const EmptyQueue: StoryObj<typeof ProductionPanel> = { args: { building: { ...sampleBarracks, queue: [], rally: null } } }
export const FullQueue: StoryObj<typeof ProductionPanel> = {
  args: { building: { ...sampleBarracks, queue: ['infantry', 'infantry', 'shooter', 'shooter', 'infantry'] } },
}
export const UnderConstruction: StoryObj<typeof ProductionPanel> = {
  args: { building: { ...sampleBarracks, complete: false, buildProgress: 50, queue: [] } },
}
