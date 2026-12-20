import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProductionPanel } from './ProductionPanel'
import { sampleBarracks, sampleCamp, sampleHq } from './storyData'

const meta: Meta<typeof ProductionPanel> = {
  component: ProductionPanel,
  args: { building: sampleBarracks, camp: sampleCamp, onProduce: () => {}, onResearch: () => {} },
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
export const HqResearch: StoryObj<typeof ProductionPanel> = { args: { building: sampleHq, camp: { ...sampleCamp, crystal: 150 } } }
export const HqResearching: StoryObj<typeof ProductionPanel> = {
  args: { building: sampleHq, camp: { ...sampleCamp, researchTier: 2, researchProgress: 180 } },
}
export const GuardiansTierTwo: StoryObj<typeof ProductionPanel> = { args: { camp: { ...sampleCamp, tier: 2, crystal: 200 } } }
export const EliteCapReached: StoryObj<typeof ProductionPanel> = {
  args: { camp: { ...sampleCamp, tier: 3, crystal: 500, ore: 900, eliteCount: 3 } },
}
export const OtherFaction: StoryObj<typeof ProductionPanel> = { args: { camp: { ...sampleCamp, factionId: 'swarm', tier: 2 } } }
