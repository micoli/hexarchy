import type { Meta, StoryObj } from '@storybook/react-vite'
import { CELESTIAL_BODIES } from '../content/celestialBodies'
import { BodyCard } from './BodyCard'

const meta: Meta<typeof BodyCard> = { component: BodyCard }

export default meta

export const CinderMoon: StoryObj<typeof BodyCard> = { args: { body: CELESTIAL_BODIES[0] } }
export const EmberDunes: StoryObj<typeof BodyCard> = { args: { body: CELESTIAL_BODIES[1] } }
export const GlacierMoon: StoryObj<typeof BodyCard> = { args: { body: CELESTIAL_BODIES[2] } }
export const ToxicWorld: StoryObj<typeof BodyCard> = { args: { body: CELESTIAL_BODIES[3] } }
