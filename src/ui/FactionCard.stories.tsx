import type { Meta, StoryObj } from '@storybook/react-vite'
import { FactionCard } from './FactionCard'

const meta: Meta<typeof FactionCard> = { component: FactionCard, args: { factionId: 'guardians', abilities: [] } }

export default meta

export const NoAbilityYet: StoryObj<typeof FactionCard> = {}
export const WithAbilities: StoryObj<typeof FactionCard> = { args: { abilities: ['Dôme', 'Sursaut'] } }
