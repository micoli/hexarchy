import type { Meta, StoryObj } from '@storybook/react-vite'
import { Hud } from './Hud'
import { sampleBarracks, sampleCamp, sampleCampColors, sampleMap, sampleMinimap, sampleSelectedUnits } from './storyData'

const meta: Meta<typeof Hud> = {
  component: Hud,
  args: {
    tick: 2065,
    seed: 20260101,
    bodyId: 'cinder-moon',
    duration: 10,
    camp: sampleCamp,
    selectedUnits: sampleSelectedUnits,
    selectedBuilding: null,
    placing: null,
    notice: null,
    alerts: [],
    attackMoveArmed: false,
    map: sampleMap(),
    minimap: sampleMinimap,
    campColors: sampleCampColors,
    outcome: null,
    onRotate: () => {},
    onBuild: () => {},
    onCancelPlacement: () => {},
    onProduce: () => {},
    onResearch: () => {},
    onStop: () => {},
    onStance: () => {},
    onAttackMove: () => {},
    onFocus: () => {},
  },
}

export default meta

export const Default: StoryObj<typeof Hud> = {}
export const BuildingSelected: StoryObj<typeof Hud> = { args: { selectedUnits: [], selectedBuilding: sampleBarracks } }
export const Placing: StoryObj<typeof Hud> = { args: { placing: 'refinery' } }
export const WithAlert: StoryObj<typeof Hud> = { args: { notice: { reason: 'insufficient-resources', untilTick: 9999 } } }
export const UnderAttack: StoryObj<typeof Hud> = {
  args: { alerts: [{ kind: 'hq-attacked' }, { kind: 'hazard-imminent', hazard: 'lightning-storm', seconds: 18 }] },
}
