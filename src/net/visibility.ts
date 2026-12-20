import type { Snapshot } from '../shared/snapshot'

export type Viewer = { kind: 'camp'; camp: number } | { kind: 'full' }

// Extension point for the Brouillard de guerre: for now every viewer receives the complete state.
export const snapshotFor = (snapshot: Snapshot, _viewer: Viewer): Snapshot => snapshot
