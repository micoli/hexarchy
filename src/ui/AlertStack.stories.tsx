import type { Meta, StoryObj } from '@storybook/react-vite'
import { AlertStack } from './AlertStack'

const meta: Meta<typeof AlertStack> = { component: AlertStack }

export default meta

export const HqAttacked: StoryObj<typeof AlertStack> = { args: { alerts: [{ kind: 'hq-attacked' }] } }
export const HazardImminent: StoryObj<typeof AlertStack> = {
  args: { alerts: [{ kind: 'hazard-imminent', hazard: 'lightning-storm', seconds: 24 }] },
}
export const Both: StoryObj<typeof AlertStack> = {
  args: { alerts: [{ kind: 'hq-attacked' }, { kind: 'hazard-active', hazard: 'radiation' }] },
}
export const Quiet: StoryObj<typeof AlertStack> = { args: { alerts: [] } }
