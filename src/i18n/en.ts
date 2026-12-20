import type { Messages } from './fr'

export const en: Messages = {
  title: 'Hexarchy',
  language: 'Language',
  hud: {
    body: 'Celestial body',
    seed: 'Seed',
    rotateLeft: 'Rotate left',
    rotateRight: 'Rotate right',
    help: 'Left click or drag: select · Right click: order · WASD: camera · Q/E: rotate · Wheel: zoom',
    resources: { ore: 'Ore', crystal: 'Crystal', population: 'Population', time: 'Time' },
    build: {
      title: 'Build',
      cost: 'Ore',
      placing: 'Pick a free tile inside the Zone of influence · right click or Esc: cancel',
    },
    production: {
      title: 'Production',
      queue: 'Queue',
      empty: 'Queue empty',
      underConstruction: 'Under construction',
      rally: 'Rally point',
      rallyHint: 'Right click a tile: set the Rally point',
      noRally: 'None',
      produce: 'Produce',
    },
    selection: {
      title: 'Selection',
      none: 'No unit selected',
      workerHint: 'Right click a deposit: gather. Drops off at the nearest HQ or Refinery.',
    },
    reasons: {
      invalid: 'Invalid order',
      'tile-occupied': 'Tile occupied',
      'out-of-influence': 'Outside the Zone of influence',
      'insufficient-resources': 'Not enough resources',
      'tier-locked': 'Tech tier too low',
      'queue-full': 'Production queue full',
      'population-cap': 'Population cap reached',
      'not-built': 'Building under construction',
    },
  },
  buildings: {
    hq: 'HQ',
    refinery: 'Refinery',
    barracks: 'Barracks',
    generator: 'Power generator',
  },
  units: {
    worker: 'Worker',
    infantry: 'Infantry',
    shooter: 'Shooter',
  },
  bodies: {
    'cinder-moon': 'Cinder moon',
  },
}
