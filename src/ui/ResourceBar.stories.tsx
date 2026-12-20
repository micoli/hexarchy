import type { Meta, StoryObj } from '@storybook/react-vite'
import { ResourceBar } from './ResourceBar'
import { sampleCamp } from './storyData'

const meta: Meta<typeof ResourceBar> = { component: ResourceBar, args: { camp: sampleCamp, tick: 2065, duration: 10 } }

export default meta

export const Default: StoryObj<typeof ResourceBar> = {}
export const AtCap: StoryObj<typeof ResourceBar> = { args: { camp: { ...sampleCamp, population: 18 } } }
export const NoCamp: StoryObj<typeof ResourceBar> = { args: { camp: null, tick: 0 } }
