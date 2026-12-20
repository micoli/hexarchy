import { decodeBits } from '../shared/bits'
import type { Axial } from '../shared/hex'
import { type HexMap, tileIndex } from '../shared/hexMap'
import type { CampSnapshot, Snapshot } from '../shared/snapshot'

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
})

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
    units: snapshot.units.filter((unit) => unit.camp === own || sees(unit.tile) || sees(unit.next)),
    buildings: snapshot.buildings.filter((building) => building.camp === own || sees(building.tile)),
    deposits: snapshot.deposits.filter((deposit) => explored[tileIndex(map, deposit.tile)] === 1),
    shots: snapshot.shots.filter((shot) => shot.camp === own || sees(shot.from) || sees(shot.to)),
    fog: snapshot.fog.map((entry, camp) => (camp === own ? entry : null)),
  }
}
