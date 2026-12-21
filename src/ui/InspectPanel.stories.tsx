import type { Meta, StoryObj } from '@storybook/react-vite'
import { CAMP_COLORS } from '../content/campColors'
import { InspectPanel } from './InspectPanel'
import { sampleSelectedUnits } from './storyData'

const meta: Meta<typeof InspectPanel> = {
  component: InspectPanel,
  args: { campNames: ['Nova', 'Orion'], campColors: [...CAMP_COLORS] },
}

export default meta

export const Units: StoryObj<typeof InspectPanel> = { args: { units: sampleSelectedUnits, building: null } }
