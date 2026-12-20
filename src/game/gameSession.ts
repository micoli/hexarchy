import { BUILDINGS, type BuildingId } from '../content/buildings'
import type { UnitId } from '../content/units'
import { createGameRenderer, type GameRenderer } from '../render/gameRenderer'
import { TICK_DURATION_MS } from '../shared/constants'
import { type Axial, hexDistance, hexEquals } from '../shared/hex'
import type { SimEvent } from '../shared/orders'
import type { Snapshot } from '../shared/snapshot'
import { attachCameraInput } from './cameraInput'
import { INITIAL_HUD, type UnitCount, useHudStore } from './hudStore'
import type { WorldConfig } from './messages'
import { LOCAL_CAMP } from './sessionConfig'
import { createSimClient } from './simClient'

const HUD_UPDATE_EVERY_TICKS = 2
const NOTICE_TICKS = 30
const LEFT_BUTTON = 0
const DRAG_THRESHOLD_PX = 5

export interface GameSession {
  rotate(direction: 1 | -1): void
  startPlacement(building: BuildingId): void
  cancelPlacement(): void
  produce(unit: UnitId): void
  dispose(): void
}

interface Selection {
  units: number[]
  buildingId: number | null
}

const EMPTY_SELECTION: Selection = { units: [], buildingId: null }

export const startGameSession = (canvas: HTMLCanvasElement, config: WorldConfig): GameSession => {
  let renderer: GameRenderer | null = null
  let selection = EMPTY_SELECTION
  let placing: BuildingId | null = null
  let latest: Snapshot = { tick: 0, camps: [], units: [], buildings: [], deposits: [] }
  let noticeUntil = 0
  let dragStart: { x: number; y: number } | null = null
  const cleanups: (() => void)[] = []

  useHudStore.setState({ ...INITIAL_HUD, seed: config.seed, bodyId: config.bodyId, duration: config.duration, selectionRect: null })

  const ownUnits = () => latest.units.filter((unit) => unit.camp === LOCAL_CAMP)
  const ownBuildingAt = (tile: Axial) => latest.buildings.find((building) => building.camp === LOCAL_CAMP && hexEquals(building.tile, tile))

  const publishSelection = () => {
    const counts = new Map<UnitId, number>()
    for (const unit of latest.units) {
      if (selection.units.includes(unit.id)) counts.set(unit.kind, (counts.get(unit.kind) ?? 0) + 1)
    }
    const selectedUnits: UnitCount[] = [...counts].map(([kind, count]) => ({ kind, count }))
    const selectedBuilding = latest.buildings.find((building) => building.id === selection.buildingId) ?? null
    useHudStore.setState({ selectedUnits, selectedBuilding })
  }

  const select = (next: Selection) => {
    selection = next
    renderer?.setSelection(next)
    publishSelection()
  }

  const setPlacing = (building: BuildingId | null) => {
    placing = building
    if (!building) renderer?.setGhost(null)
    useHudStore.setState({ placing: building })
  }

  const publishStats = (notice: SimEvent | undefined) => {
    const state: Partial<ReturnType<typeof useHudStore.getState>> = { tick: latest.tick, camp: latest.camps[LOCAL_CAMP] ?? null }
    if (notice) {
      noticeUntil = latest.tick + NOTICE_TICKS
      state.notice = { reason: notice.reason, untilTick: noticeUntil }
    }
    useHudStore.setState(state)
    publishSelection()
  }

  const nearestWorker = (tile: Axial) =>
    ownUnits()
      .filter((unit) => unit.kind === 'worker')
      .sort((a, b) => hexDistance(a.tile, tile) - hexDistance(b.tile, tile) || a.id - b.id)[0]

  const placeBuilding = (tile: Axial) => {
    if (!placing) return
    const selectedWorker = ownUnits().find((unit) => unit.kind === 'worker' && selection.units.includes(unit.id))
    const builder = selectedWorker ?? nearestWorker(tile)
    if (builder) client.sendOrder({ kind: 'build', unitId: builder.id, building: placing, tile })
    setPlacing(null)
  }

  const onPointerDown = (event: PointerEvent) => {
    if (event.button === LEFT_BUTTON) dragStart = { x: event.clientX, y: event.clientY }
  }

  const isDrag = (event: PointerEvent) =>
    dragStart !== null && Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y) > DRAG_THRESHOLD_PX

  const onPointerMove = (event: PointerEvent) => {
    if (placing) renderer?.setGhost(renderer.pickTile(event.clientX, event.clientY))
    if (!dragStart || !isDrag(event) || placing) return
    const bounds = canvas.getBoundingClientRect()
    useHudStore.setState({
      selectionRect: {
        x: Math.min(dragStart.x, event.clientX) - bounds.left,
        y: Math.min(dragStart.y, event.clientY) - bounds.top,
        width: Math.abs(event.clientX - dragStart.x),
        height: Math.abs(event.clientY - dragStart.y),
      },
    })
  }

  const clickSelect = (event: PointerEvent) => {
    const unitId = renderer!.pickUnit(event.clientX, event.clientY)
    if (unitId !== null && ownUnits().some((unit) => unit.id === unitId)) return select({ units: [unitId], buildingId: null })
    const tile = renderer!.pickTile(event.clientX, event.clientY)
    const building = tile ? ownBuildingAt(tile) : undefined
    select(building ? { units: [], buildingId: building.id } : EMPTY_SELECTION)
  }

  const onPointerUp = (event: PointerEvent) => {
    if (!renderer || event.button !== LEFT_BUTTON || !dragStart) return
    const dragged = isDrag(event)
    const start = dragStart
    dragStart = null
    useHudStore.setState({ selectionRect: null })
    if (placing) {
      const tile = renderer.pickTile(event.clientX, event.clientY)
      if (tile) placeBuilding(tile)
      return
    }
    if (!dragged) return clickSelect(event)
    const own = new Set(ownUnits().map((unit) => unit.id))
    select({
      units: renderer.pickUnitsInRect(start.x, start.y, event.clientX, event.clientY).filter((id) => own.has(id)),
      buildingId: null,
    })
  }

  const onContextMenu = (event: MouseEvent) => {
    event.preventDefault()
    if (placing) return setPlacing(null)
    if (!renderer) return
    const tile = renderer.pickTile(event.clientX, event.clientY)
    if (!tile) return
    if (selection.buildingId !== null) {
      renderer.showMarker(tile)
      return client.sendOrder({ kind: 'rally', buildingId: selection.buildingId, tile })
    }
    if (selection.units.length === 0) return
    renderer.showMarker(tile)
    const deposit = latest.deposits.find((candidate) => hexEquals(candidate.tile, tile))
    if (deposit) return client.sendOrder({ kind: 'collect', unitIds: selection.units, depositId: deposit.id })
    client.sendOrder({ kind: 'move', unitIds: selection.units, target: tile })
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.code === 'Escape') setPlacing(null)
  }

  const client = createSimClient(config, {
    onReady: (map) => {
      renderer = createGameRenderer(canvas, map)
      renderer.start(TICK_DURATION_MS)
      cleanups.push(attachCameraInput(canvas, renderer.camera))
      const onResize = () => renderer?.resize()
      window.addEventListener('resize', onResize)
      window.addEventListener('keydown', onKeyDown)
      canvas.addEventListener('pointerdown', onPointerDown)
      canvas.addEventListener('pointermove', onPointerMove)
      canvas.addEventListener('pointerup', onPointerUp)
      canvas.addEventListener('contextmenu', onContextMenu)
      cleanups.push(() => {
        window.removeEventListener('resize', onResize)
        window.removeEventListener('keydown', onKeyDown)
        canvas.removeEventListener('pointerdown', onPointerDown)
        canvas.removeEventListener('pointermove', onPointerMove)
        canvas.removeEventListener('pointerup', onPointerUp)
        canvas.removeEventListener('contextmenu', onContextMenu)
      })
    },
    onSnapshot: (snapshot, events, receivedAt) => {
      latest = snapshot
      renderer?.setSnapshot(snapshot, receivedAt)
      const rejected = events.find((event) => event.kind === 'rejected')
      if (!rejected && snapshot.tick % HUD_UPDATE_EVERY_TICKS !== 0) return
      publishStats(rejected)
    },
  })

  return {
    rotate: (direction) => renderer?.camera.rotate(direction),
    startPlacement: (building) => setPlacing(BUILDINGS[building].buildable ? building : null),
    cancelPlacement: () => setPlacing(null),
    produce: (unit) => {
      if (selection.buildingId !== null) client.sendOrder({ kind: 'produce', buildingId: selection.buildingId, unit })
    },
    dispose: () => {
      for (const cleanup of cleanups) cleanup()
      client.dispose()
      renderer?.dispose()
    },
  }
}
