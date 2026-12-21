import { UNITS } from '../content/units'
import { decodeBits } from '../shared/bits'
import type { Axial } from '../shared/hex'
import { type HexMap, tileIndex } from '../shared/hexMap'
import type { CampSnapshot, Snapshot, UnitSnapshot } from '../shared/snapshot'

export type Viewer = { kind: 'camp'; camp: number } | { kind: 'full' }

const concealed = (camp: CampSnapshot): CampSnapshot => ({
  ...camp,
  ore: 0,
  crystal: 0,
  tier: 0,
  population: 0,
  populationCap: 0,
  eliteCount: 0,
  researchTier: 0,
  researchProgress: 0,
  abilityCooldowns: camp.abilityCooldowns.map(() => 0),
})

// A rival sees an Illusion exactly as a real unit: full health, no hint of the trick.
const asSeenByRival = (unit: UnitSnapshot): UnitSnapshot => {
  const def = UNITS[unit.kind]
  return {
    ...unit,
    hp: unit.illusion ? def.hp : unit.hp,
    shield: unit.illusion ? def.shield : unit.shield,
    constructing: false,
    illusion: false,
    detectedBy: [],
  }
}

// What the Hôte may tell a Joueur: own Camp in full, rivals only where its Brouillard de guerre shows them. A Spectateur sees everything.
export const snapshotFor = (snapshot: Snapshot, viewer: Viewer, map: HexMap): Snapshot => {
  if (viewer.kind === 'full') return { ...snapshot, fog: snapshot.fog.map(() => null) }

  const { camp: own } = viewer
  const fog = snapshot.fog[own]
  const tiles = map.terrains.length
  const visible = fog ? decodeBits(fog.visible, tiles) : new Uint8Array(tiles)
  const explored = fog ? decodeBits(fog.explored, tiles) : new Uint8Array(tiles)
  const sees = (tile: Axial | null) => tile !== null && visible[tileIndex(map, tile)] === 1

  return {
    ...snapshot,
    camps: snapshot.camps.map((camp) => (camp.id === own ? camp : concealed(camp))),
    units: snapshot.units
      .filter((unit) => unit.camp === own || ((sees(unit.tile) || sees(unit.next)) && (!unit.burrowed || unit.detectedBy.includes(own))))
      .map((unit) => (unit.camp === own ? unit : asSeenByRival(unit))),
    buildings: snapshot.buildings.filter((building) => building.camp === own || sees(building.tile)),
    deposits: snapshot.deposits.filter((deposit) => explored[tileIndex(map, deposit.tile)] === 1),
    shots: snapshot.shots.filter((shot) => shot.camp === own || sees(shot.from) || sees(shot.to)),
    blasts: snapshot.blasts.filter((blast) => blast.camp === own || sees(blast.tile)),
    fog: snapshot.fog.map((entry, camp) => (camp === own ? entry : null)),
  }
}
