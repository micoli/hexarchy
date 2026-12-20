import { createGameRenderer, type GameRenderer } from '../render/gameRenderer'
import { TICK_DURATION_MS } from '../shared/constants'
import type { Snapshot } from '../shared/snapshot'
import { attachCameraInput } from './cameraInput'
import { useHudStore } from './hudStore'
import type { WorldConfig } from './messages'
import { createSimClient } from './simClient'

const HUD_UPDATE_EVERY_TICKS = 2
const LEFT_BUTTON = 0
const DRAG_THRESHOLD_PX = 5

export interface GameSession {
  rotate(direction: 1 | -1): void
  dispose(): void
}

export const startGameSession = (canvas: HTMLCanvasElement, config: WorldConfig): GameSession => {
  let renderer: GameRenderer | null = null
  let selection: number[] = []
  let latest: Snapshot = { tick: 0, units: [] }
  const cleanups: (() => void)[] = []

  useHudStore.setState({ seed: config.seed, bodyId: config.bodyId, tick: 0, unitCount: 0, selectedCount: 0 })

  const select = (ids: number[]) => {
    selection = ids
    renderer?.setSelection(ids)
    useHudStore.setState({ selectedCount: ids.length })
  }

  let dragStart: { x: number; y: number } | null = null

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== LEFT_BUTTON) return
    dragStart = { x: event.clientX, y: event.clientY }
  }

  const isDrag = (event: PointerEvent) =>
    dragStart !== null && Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y) > DRAG_THRESHOLD_PX

  const onPointerMove = (event: PointerEvent) => {
    if (!dragStart || !isDrag(event)) return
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

  const onPointerUp = (event: PointerEvent) => {
    if (!renderer || event.button !== LEFT_BUTTON || !dragStart) return
    if (isDrag(event)) select(renderer.pickUnitsInRect(dragStart.x, dragStart.y, event.clientX, event.clientY))
    else {
      const unitId = renderer.pickUnit(event.clientX, event.clientY)
      select(unitId === null ? [] : [unitId])
    }
    dragStart = null
    useHudStore.setState({ selectionRect: null })
  }

  const onContextMenu = (event: MouseEvent) => {
    event.preventDefault()
    if (!renderer || selection.length === 0) return
    const target = renderer.pickTile(event.clientX, event.clientY)
    if (!target) return
    renderer.showMarker(target)
    client.sendOrder({ kind: 'move', unitIds: selection, target })
  }

  const client = createSimClient(config, {
    onReady: (map) => {
      renderer = createGameRenderer(canvas, map)
      renderer.start(TICK_DURATION_MS)
      cleanups.push(attachCameraInput(canvas, renderer.camera))
      const onResize = () => renderer?.resize()
      window.addEventListener('resize', onResize)
      canvas.addEventListener('pointerdown', onPointerDown)
      canvas.addEventListener('pointermove', onPointerMove)
      canvas.addEventListener('pointerup', onPointerUp)
      canvas.addEventListener('contextmenu', onContextMenu)
      cleanups.push(() => {
        window.removeEventListener('resize', onResize)
        canvas.removeEventListener('pointerdown', onPointerDown)
        canvas.removeEventListener('pointermove', onPointerMove)
        canvas.removeEventListener('pointerup', onPointerUp)
        canvas.removeEventListener('contextmenu', onContextMenu)
      })
    },
    onSnapshot: (snapshot, receivedAt) => {
      latest = snapshot
      renderer?.setSnapshot(snapshot, receivedAt)
      if (snapshot.tick % HUD_UPDATE_EVERY_TICKS !== 0) return
      useHudStore.setState({ tick: latest.tick, unitCount: latest.units.length })
    },
  })

  return {
    rotate: (direction) => renderer?.camera.rotate(direction),
    dispose: () => {
      for (const cleanup of cleanups) cleanup()
      client.dispose()
      renderer?.dispose()
    },
  }
}
