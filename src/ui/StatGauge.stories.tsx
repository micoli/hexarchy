import type { Meta, StoryObj } from '@storybook/react-vite'
import { StatGauge } from './StatGauge'

const meta: Meta<typeof StatGauge> = { component: StatGauge, args: { label: 'PV', value: 90, total: 120 } }

export default meta

export const Hull: StoryObj<typeof StatGauge> = {}
export const Shield: StoryObj<typeof StatGauge> = { args: { label: 'Bouclier', value: 30, total: 80, tone: 'shield' } }
export const Empty: StoryObj<typeof StatGauge> = { args: { value: 0 } }
