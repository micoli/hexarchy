import { playSound } from '../audio/player'
import { soundEventsBetween } from '../audio/soundEvents'
import { ABILITIES, type AbilityId } from '../content/abilities'
import { BUILDINGS, type BuildingId } from '../content/buildings'
import { CAMP_COLORS } from '../content/campColors'
import { findCelestialBody } from '../content/celestialBodies'
import type { Stance } from '../content/combat'
import { activeAbilitiesOf } from '../content/factions'
import { UNITS, type UnitId } from '../content/units'
import { createGameRenderer, type GameRenderer } from '../render/gameRenderer'
import { decodeBits } from '../shared/bits'
import { TICK_DURATION_MS } from '../shared/constants'
import { type Axial, axialToWorld, hexEquals } from '../shared/hex'
import type { LobbySettings, RoomState } from '../shared/lobby'
import type { Order, SimEvent } from '../shared/orders'
import type { Snapshot } from '../shared/snapshot'
import type { GeneratedWorld } from '../sim/worldGenerator'
import { type AlertState, currentAlerts, INITIAL_ALERT_STATE, nextAlertState } from './alerts'
import { attachCameraInput } from './cameraInput'
import { INITIAL_HUD, type MinimapData, type SelectedUnit, useHudStore } from './hudStore'
import { pickBuilder } from './pickBuilder'
import { type LiveFrame, subscribeFrames } from './sessionStore'

const HUD_UPDATE_EVERY_TICKS = 2
const NOTICE_TICKS = 30
const LEFT_BUTTON = 0

const DRAG_THRESHOLD_PX = 5
const DOUBLE_TAP_MS = 350

export interface GameSession {
  rotate(direction: 1 | -1): void
  startPlacement(building: BuildingId): void
  cancelPlacement(): void
  produce(unit: UnitId): void
  research(): void
  stop(): void
  setStance(stance: Stance): void
  armAttackMove(): void
  armPing(): void
  armLasso(): void
  selectArmy(): void
  cancel(): void
  armAbility(slot: number): void
  burrow(burrowed: boolean): void
  focus(tile: Axial): void
  applyRoom(room: RoomState): void
  dispose(): void
}

export interface GameSessionOptions {
  world: GeneratedWorld
  settings: LobbySettings
  // Snapshot shown while the Lobby is open, before the first Tick arrives.
  preview: Snapshot
  // The local Camp, or null for a Spectateur who cannot give Orders.
  getCamp(): number | null
  // A Spectateur, or a Camp that fell, sees the whole map and gets no HQ alerts.
  isWatching(): boolean
  // Lets the viewer select any Camp's units and buildings, without giving Orders.
  inspect?: boolean
  sendOrder(order: Order): void
  sendPing(tile: Axial): void
}

interface Selection {
  units: number[]
  buildingId: number | null
}

const EMPTY_SELECTION: Selection = { units: [], buildingId: null }

export const startGameSession = (canvas: HTMLCanvasElement, options: GameSessionOptions): GameSession => {
  const { world, settings, getCamp, isWatching, inspect = false, sendOrder, sendPing } = options
  let renderer: GameRenderer | null = null
  let selection = EMPTY_SELECTION
  let placing: BuildingId | null = null
  let latest: Snapshot = options.preview
  let lastEventTick = -1
  let focusedOnHq = false
  let noticeUntil = 0
  let dragStart: { x: number; y: number } | null = null
  let alertState: AlertState = INITIAL_ALERT_STATE
  let attackMoveArmed = false
  let pingArmed = false
  let lassoArmed = false
  let armedAbility: AbilityId | null = null
  let previous: Snapshot | null = null
  let announcedAlerts = 0
  let campColors: number[] = []
  let fogKey = ''
  let fogVisible: Uint8Array | null = null
  let fogExplored: Uint8Array | null = null
  const cleanups: (() => void)[] = []

  useHudStore.setState({
    ...INITIAL_HUD,
    seed: settings.seed,
    bodyId: settings.bodyId,
    duration: settings.duration,
    map: world.map,
    selectionRect: null,
  })

  const ownUnits = () => latest.units.filter((unit) => unit.camp === getCamp())
  const ownBuildingAt = (tile: Axial) => latest.buildings.find((building) => building.camp === getCamp() && hexEquals(building.tile, tile))

  const selectableUnits = () => (inspect ? latest.units : ownUnits())
  const selectableBuildingAt = (tile: Axial) =>
    inspect ? latest.buildings.find((building) => hexEquals(building.tile, tile)) : ownBuildingAt(tile)

  const unfinishedBuildingAt = (tile: Axial) => {
    const building = ownBuildingAt(tile)
    return building && !building.complete ? building : undefined
  }

  const publishSelection = () => {
    const selectedUnits: SelectedUnit[] = latest.units
      .filter((unit) => selection.units.includes(unit.id))
      .map(({ id, camp, kind, hp, shield, stance, burrowed }) => ({ id, camp, kind, hp, shield, stance, burrowed }))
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

  const fogFor = (game: Snapshot) => {
    const camp = getCamp()
    const entry = camp === null || isWatching() ? null : game.fog[camp]
    if (!entry) {
      fogKey = ''
      fogVisible = fogExplored = null
      return
    }
    const key = entry.visible + entry.explored
    if (key === fogKey) return
    fogKey = key
    const tiles = world.map.terrains.length
    fogVisible = decodeBits(entry.visible, tiles)
    fogExplored = decodeBits(entry.explored, tiles)
  }

  const minimapOf = (game: Snapshot): MinimapData => ({
    dots: [
      ...game.units.map((unit) => ({ camp: unit.camp, tile: unit.tile, building: false })),
      ...game.buildings.map((building) => ({ camp: building.camp, tile: building.tile, building: true })),
    ],
    deposits: game.deposits.map((deposit) => deposit.tile),
    visible: fogVisible,
    explored: fogExplored,
    hazards: game.hazards.map(({ tile, radius, phase }) => ({ tile, radius, phase })),
  })

  const publishStats = (notice: SimEvent | undefined) => {
    alertState = nextAlertState(alertState, latest, getCamp())
    const alerts = currentAlerts(alertState, latest, isWatching())
    if (alerts.length > announcedAlerts) playSound('alert')
    announcedAlerts = alerts.length
    const state: Partial<ReturnType<typeof useHudStore.getState>> = {
      tick: latest.tick,
      camp: latest.camps[getCamp() ?? -1] ?? null,
      alerts,
      minimap: minimapOf(latest),
      outcome: latest.outcome,
    }
    if (notice) {
      noticeUntil = latest.tick + NOTICE_TICKS
      state.notice = { reason: notice.reason, untilTick: noticeUntil }
    }
    useHudStore.setState(state)
    publishSelection()
  }

  const placeBuilding = (tile: Axial) => {
    if (!placing) return
    const builder = pickBuilder(ownUnits(), selection.units, tile)
    if (builder) sendOrder({ kind: 'build', unitId: builder.id, building: placing, tile })
    setPlacing(null)
  }

  const setArmedAbility = (ability: AbilityId | null) => {
    armedAbility = ability
    if (!ability) renderer?.setGhost(null)
    useHudStore.setState({ armedAbility: ability })
  }

  const armAbility = (slot: number) => {
    const camp = latest.camps[getCamp() ?? -1]
    const id = camp ? activeAbilitiesOf(camp.factionId)[slot] : undefined
    if (!id || isWatching()) return
    setArmedAbility(armedAbility === id ? null : id)
  }

  const castAt = (event: PointerEvent) => {
    const ability = armedAbility
    if (!ability || !renderer) return
    setArmedAbility(null)
    if (ABILITIES[ability].target === 'unit') {
      const unitId = renderer.pickUnit(event.clientX, event.clientY)
      if (unitId !== null && ownUnits().some((unit) => unit.id === unitId)) sendOrder({ kind: 'ability', ability, unitId })
      return
    }
    const tile = renderer.pickTile(event.clientX, event.clientY)
    if (!tile) return
    renderer.showMarker(tile)
    sendOrder({ kind: 'ability', ability, tile })
  }

  const burrowSelection = (burrowed: boolean) => {
    if (selection.units.length > 0 && getCamp() !== null) sendOrder({ kind: 'burrow', unitIds: selection.units, burrowed })
  }

  const toggleBurrow = () => {
    const mine = latest.units.filter((unit) => selection.units.includes(unit.id))
    if (mine.length > 0) burrowSelection(!mine.every((unit) => unit.burrowed))
  }

  const setAttackMoveArmed = (armed: boolean) => {
    attackMoveArmed = armed
    useHudStore.setState({ attackMoveArmed: armed })
  }

  const armAttackMove = () => {
    if (getCamp() === null || selection.units.length === 0) return
    setAttackMoveArmed(!attackMoveArmed)
  }

  const setPingArmed = (armed: boolean) => {
    pingArmed = armed
    useHudStore.setState({ pingArmed: armed })
  }

  const armPing = () => {
    setPingArmed(!pingArmed)
  }

  const setLassoArmed = (armed: boolean) => {
    lassoArmed = armed
    useHudStore.setState({ lassoArmed: armed })
  }

  const armLasso = () => setLassoArmed(!lassoArmed)

  const selectArmy = () => {
    const army = ownUnits().filter((unit) => UNITS[unit.kind].attack !== null)
    select({ units: army.map((unit) => unit.id), buildingId: null })
  }

  const cancelModes = () => {
    setLassoArmed(false)
    setPlacing(null)
    setAttackMoveArmed(false)
    setArmedAbility(null)
    setPingArmed(false)
  }

  const cancelOrDeselect = () => {
    if (lassoArmed || pingArmed || attackMoveArmed || placing || armedAbility) return cancelModes()
    select(EMPTY_SELECTION)
  }

  const stopSelection = () => {
    if (selection.units.length > 0 && getCamp() !== null) sendOrder({ kind: 'stop', unitIds: selection.units })
  }

  const setSelectionStance = (stance: Stance) => {
    if (selection.units.length > 0 && getCamp() !== null) sendOrder({ kind: 'stance', unitIds: selection.units, stance })
  }

  const toggleStance = () => {
    const mine = latest.units.filter((unit) => selection.units.includes(unit.id))
    if (mine.length === 0) return
    setSelectionStance(mine.every((unit) => unit.stance === 'aggressive') ? 'defensive' : 'aggressive')
  }

  const enemyAt = (event: MouseEvent): { kind: 'unit' | 'building'; id: number } | null => {
    const camp = getCamp()
    const unitId = renderer!.pickUnit(event.clientX, event.clientY)
    const unit = latest.units.find((candidate) => candidate.id === unitId)
    if (unit && unit.camp !== camp) return { kind: 'unit', id: unit.id }
    const tile = renderer!.pickTile(event.clientX, event.clientY)
    const building = tile ? latest.buildings.find((candidate) => candidate.camp !== camp && hexEquals(candidate.tile, tile)) : undefined
    return building ? { kind: 'building', id: building.id } : null
  }

  let lastPointerType = 'mouse'

  const onPointerDown = (event: PointerEvent) => {
    lastPointerType = event.pointerType
    if (!event.isPrimary) return
    if (event.button === LEFT_BUTTON) dragStart = { x: event.clientX, y: event.clientY }
  }

  const pingAt = (event: PointerEvent) => {
    const tile = renderer?.pickTile(event.clientX, event.clientY)
    if (tile) sendPing(tile)
  }

  const isDrag = (event: PointerEvent) =>
    dragStart !== null && Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y) > DRAG_THRESHOLD_PX

  const onPointerMove = (event: PointerEvent) => {
    if (placing) renderer?.setGhost(renderer.pickTile(event.clientX, event.clientY))
    if (armedAbility) {
      const effect = ABILITIES[armedAbility].effect
      renderer?.setGhost(renderer.pickTile(event.clientX, event.clientY), effect && 'radius' in effect ? effect.radius : 1)
    }
    if (!lassoArmed || !dragStart || !isDrag(event) || placing) return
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

  let lastTap: { unitId: number; at: number } | null = null

  // A double tap on a unit selects every own unit of that kind on screen.
  const selectTapped = (tapped: { id: number; camp: number; kind: UnitId }, event: PointerEvent) => {
    const doubled = lastTap !== null && lastTap.unitId === tapped.id && event.timeStamp - lastTap.at < DOUBLE_TAP_MS
    lastTap = { unitId: tapped.id, at: event.timeStamp }
    if (!doubled) return select({ units: [tapped.id], buildingId: null })
    const bounds = canvas.getBoundingClientRect()
    const onScreen = new Set(renderer!.pickUnitsInRect(bounds.left, bounds.top, bounds.right, bounds.bottom))
    const sameKind = selectableUnits().filter((unit) => unit.camp === tapped.camp && unit.kind === tapped.kind && onScreen.has(unit.id))
    select({ units: sameKind.map((unit) => unit.id), buildingId: null })
  }

  const clickSelect = (event: PointerEvent) => {
    const unitId = renderer!.pickUnit(event.clientX, event.clientY)
    const tapped = selectableUnits().find((unit) => unit.id === unitId)
    if (tapped) return selectTapped(tapped, event)
    const tile = renderer!.pickTile(event.clientX, event.clientY)
    const building = tile ? selectableBuildingAt(tile) : undefined
    select(building ? { units: [], buildingId: building.id } : EMPTY_SELECTION)
  }

  const onPointerUp = (event: PointerEvent) => {
    if (!renderer || event.button !== LEFT_BUTTON || !dragStart) return
    const dragged = isDrag(event)
    const start = dragStart
    dragStart = null
    useHudStore.setState({ selectionRect: null })
    // A drag without the lasso only moves the camera.
    if (dragged && !lassoArmed) return
    if (pingArmed) {
      if (!dragged) pingAt(event)
      return setPingArmed(false)
    }
    if (placing) {
      const tile = renderer.pickTile(event.clientX, event.clientY)
      if (tile) placeBuilding(tile)
      return
    }
    if (armedAbility) return dragged ? undefined : castAt(event)
    if (attackMoveArmed && !dragged) {
      const tile = renderer.pickTile(event.clientX, event.clientY)
      setAttackMoveArmed(false)
      if (!tile || selection.units.length === 0) return
      renderer.showMarker(tile)
      return sendOrder({ kind: 'amove', unitIds: selection.units, target: tile })
    }
    if (!dragged && !inspect && tapOrders(event)) return
    if (!dragged) return clickSelect(event)
    const selectable = new Set(selectableUnits().map((unit) => unit.id))
    setLassoArmed(false)
    select({
      units: renderer.pickUnitsInRect(start.x, start.y, event.clientX, event.clientY).filter((id) => selectable.has(id)),
      buildingId: null,
    })
  }

  const issueOrderAt = (event: MouseEvent) => {
    if (!renderer || getCamp() === null) return
    const tile = renderer.pickTile(event.clientX, event.clientY)
    if (!tile) return
    if (selection.buildingId !== null) {
      renderer.showMarker(tile)
      return sendOrder({ kind: 'rally', buildingId: selection.buildingId, tile })
    }
    if (selection.units.length === 0) return
    renderer.showMarker(tile)
    const enemy = enemyAt(event)
    if (enemy) return sendOrder({ kind: 'attack', unitIds: selection.units, targetKind: enemy.kind, targetId: enemy.id })
    const unfinished = unfinishedBuildingAt(tile)
    if (unfinished) return sendOrder({ kind: 'construct', unitIds: selection.units, buildingId: unfinished.id })
    const deposit = latest.deposits.find((candidate) => hexEquals(candidate.tile, tile))
    if (deposit) return sendOrder({ kind: 'collect', unitIds: selection.units, depositId: deposit.id })
    sendOrder({ kind: 'move', unitIds: selection.units, target: tile })
  }

  const ownTargetAt = (event: MouseEvent) => {
    const unitId = renderer!.pickUnit(event.clientX, event.clientY)
    if (unitId !== null && ownUnits().some((unit) => unit.id === unitId)) return true
    const tile = renderer!.pickTile(event.clientX, event.clientY)
    return tile !== null && ownBuildingAt(tile) !== undefined
  }

  const resumesConstruction = (event: MouseEvent) => {
    const unitId = renderer!.pickUnit(event.clientX, event.clientY)
    if (ownUnits().some((unit) => unit.id === unitId)) return false
    const tile = renderer!.pickTile(event.clientX, event.clientY)
    if (!tile || !unfinishedBuildingAt(tile)) return false
    return ownUnits().some((unit) => unit.kind === 'worker' && selection.units.includes(unit.id))
  }

  // A tap on anything but an own unit or building orders the current selection.
  const tapOrders = (event: PointerEvent) => {
    const hasSelection = selection.units.length > 0 || selection.buildingId !== null
    if (!hasSelection || (ownTargetAt(event) && !resumesConstruction(event))) return false
    issueOrderAt(event)
    return true
  }

  const onContextMenu = (event: MouseEvent) => {
    event.preventDefault()
    if (lastPointerType === 'touch') return
    cancelOrDeselect()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (event.code === 'Escape') cancelOrDeselect()
    else if (event.code === 'KeyL') armLasso()
    else if (event.code === 'KeyP') armPing()
    else if (event.code === 'KeyR') selectArmy()
    else if (event.code === 'KeyF') armAttackMove()
    else if (event.code === 'Digit1' || event.code === 'Digit2') armAbility(event.code === 'Digit1' ? 0 : 1)
    else if (event.code === 'KeyB') toggleBurrow()
    else if (event.code === 'KeyX') stopSelection()
    else if (event.code === 'KeyG') toggleStance()
  }

  const focusOwnHq = () => {
    const camp = getCamp()
    const hq = latest.buildings.find((building) => building.camp === camp && building.kind === 'hq')
    if (focusedOnHq || !hq || !renderer) return
    focusedOnHq = true
    const { x, z } = axialToWorld(hq.tile)
    renderer.camera.focus(x, z)
  }

  const playSounds = (game: Snapshot) => {
    for (const sound of soundEventsBetween(previous, game, isWatching() ? null : getCamp())) playSound(sound)
    previous = game
  }

  const onFrame = ({ game, events, receivedAt }: LiveFrame) => {
    playSounds(game)
    latest = game
    focusOwnHq()
    fogFor(game)
    renderer?.setFog(fogVisible, fogExplored)
    renderer?.setSnapshot(game, receivedAt)
    const rejected = events.find((event) => event.kind === 'rejected' && event.tick > lastEventTick)
    if (rejected) lastEventTick = rejected.tick
    if (!rejected && game.tick % HUD_UPDATE_EVERY_TICKS !== 0) return
    publishStats(rejected)
  }

  const body = findCelestialBody(settings.bodyId)
  renderer = createGameRenderer(canvas, world.map, { palette: body.palette, background: body.background })
  renderer.setSnapshot(options.preview, performance.now())
  renderer.start(TICK_DURATION_MS)
  cleanups.push(attachCameraInput(canvas, renderer.camera, () => lassoArmed))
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
  cleanups.push(subscribeFrames(onFrame))

  return {
    rotate: (direction) => renderer?.camera.rotate(direction),
    startPlacement: (building) => setPlacing(BUILDINGS[building].buildable ? building : null),
    cancelPlacement: () => setPlacing(null),
    research: () => sendOrder({ kind: 'research' }),
    stop: stopSelection,
    setStance: setSelectionStance,
    armAttackMove,
    armPing,
    armLasso,
    selectArmy,
    cancel: cancelOrDeselect,
    armAbility,
    burrow: burrowSelection,
    focus: (tile) => {
      const { x, z } = axialToWorld(tile)
      renderer?.camera.focus(x, z)
    },
    applyRoom: (room) => {
      const colors: number[] = []
      room.players
        .filter((player) => player.role === 'player')
        .forEach((player, index) => {
          colors[player.camp ?? index] = player.colorIndex >= 0 ? player.colorIndex : index % CAMP_COLORS.length
        })
      campColors = colors.map((index) => CAMP_COLORS[index % CAMP_COLORS.length]!)
      useHudStore.setState({ campColors })
      renderer?.setCampColors(colors)
      renderer?.setPings(room.pings.map((ping) => ping.tile))
    },
    produce: (unit) => {
      if (selection.buildingId !== null) sendOrder({ kind: 'produce', buildingId: selection.buildingId, unit })
    },
    dispose: () => {
      for (const cleanup of cleanups) cleanup()
      renderer?.dispose()
    },
  }
}
