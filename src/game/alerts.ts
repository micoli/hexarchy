import type { Snapshot } from '../shared/snapshot'

export const HQ_ALERT_TICKS = 50

export type HudAlert =
  { kind: 'hq-attacked' } | { kind: 'hazard-imminent'; seconds: number; hazard: string } | { kind: 'hazard-active'; hazard: string }

export interface AlertState {
  hqHp: number | null
  hqAttackedUntil: number
}

export const INITIAL_ALERT_STATE: AlertState = { hqHp: null, hqAttackedUntil: -1 }

export const nextAlertState = (state: AlertState, snapshot: Snapshot, camp: number | null): AlertState => {
  const hq = snapshot.buildings.find((building) => building.camp === camp && building.kind === 'hq')
  if (!hq) return { ...state, hqHp: null }
  const hit = state.hqHp !== null && hq.hp < state.hqHp
  return { hqHp: hq.hp, hqAttackedUntil: hit ? snapshot.tick + HQ_ALERT_TICKS : state.hqAttackedUntil }
}

const TICKS_PER_SECOND = 10

export const currentAlerts = (state: AlertState, snapshot: Snapshot, watching: boolean): HudAlert[] => {
  const alerts: HudAlert[] = []
  if (!watching && snapshot.tick <= state.hqAttackedUntil) alerts.push({ kind: 'hq-attacked' })
  for (const hazard of snapshot.hazards) {
    alerts.push(
      hazard.phase === 'alert'
        ? { kind: 'hazard-imminent', seconds: Math.ceil(hazard.ticksLeft / TICKS_PER_SECOND), hazard: hazard.kind }
        : { kind: 'hazard-active', hazard: hazard.kind },
    )
  }
  return alerts
}
