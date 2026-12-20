import type { Meta, StoryObj } from '@storybook/react-vite'
import { Hud } from './Hud'
import { sampleBarracks, sampleCamp } from './storyData'

const meta: Meta<typeof Hud> = {
  component: Hud,
  args: {
    tick: 2065,
    seed: 20260101,
    bodyId: 'cinder-moon',
    duration: 10,
    camp: sampleCamp,
    selectedUnits: [{ kind: 'worker', count: 2 }],
    selectedBuilding: null,
    placing: null,
    notice: null,
    onRotate: () => {},
    onBuild: () => {},
    onCancelPlacement: () => {},
    onProduce: () => {},
  },
}

export default meta

export const Default: StoryObj<typeof Hud> = {}
export const BuildingSelected: StoryObj<typeof Hud> = { args: { selectedUnits: [], selectedBuilding: sampleBarracks } }
export const Placing: StoryObj<typeof Hud> = { args: { placing: 'refinery' } }
export const WithAlert: StoryObj<typeof Hud> = { args: { notice: { reason: 'insufficient-resources', untilTick: 9999 } } }
