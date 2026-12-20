import {
  AmbientLight,
  Color,
  CylinderGeometry,
  DirectionalLight,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  Raycaster,
  RingGeometry,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { BUILDINGS, type BuildingId } from '../content/buildings'
import { CAMP_COLORS } from '../content/campColors'
import type { UnitId } from '../content/units'
import { type Axial, axialToWorld, worldToAxial } from '../shared/hex'
import { type HexMap, mapCenter, tileIndex } from '../shared/hexMap'
import type { Snapshot } from '../shared/snapshot'
import { lerp, unitTilePosition } from './interpolation'
import { createIsoCamera, type IsoCamera } from './isoCamera'
import { buildTerrainMesh, tileHeight } from './terrainMesh'

const MAX_INSTANCES = 512
const UNIT_RADIUS = 0.38
const UNIT_HEIGHT = 0.8
const PICK_RADIUS = 0.55
const BACKGROUND = 0x05080d
const SELECTION_COLOR = 0x7df9ff
const PING_COLOR = 0xffffff
const PING_PULSE_MS = 900
const MARKER_DURATION_MS = 700
const UNFINISHED_SHADE = 0.45
const DEPOSIT_FULL_AMOUNT = 1500
const DEPOSIT_COLORS = { ore: 0x8fb4a3, crystal: 0xb48cff }

const UNIT_LOOK: Record<UnitId, { radius: number; height: number }> = {
  worker: { radius: 0.7, height: 0.75 },
  infantry: { radius: 1, height: 1 },
  shooter: { radius: 0.85, height: 1.25 },
}

const BUILDING_LOOK: Record<BuildingId, { radius: number; height: number }> = {
  hq: { radius: 1.05, height: 1.7 },
  refinery: { radius: 0.8, height: 0.9 },
  barracks: { radius: 0.9, height: 0.7 },
  generator: { radius: 0.6, height: 1.25 },
}

export interface RenderSelection {
  units: readonly number[]
  buildingId: number | null
}

export interface GameRenderer {
  camera: IsoCamera
  setSnapshot(snapshot: Snapshot, receivedAt: number): void
  setCampColors(colorIndexes: readonly number[]): void
  setPings(tiles: readonly Axial[]): void
  setSelection(selection: RenderSelection): void
  setGhost(tile: Axial | null): void
  pickTile(clientX: number, clientY: number): Axial | null
  pickUnit(clientX: number, clientY: number): number | null
  pickUnitsInRect(x0: number, y0: number, x1: number, y1: number): number[]
  showMarker(tile: Axial): void
  resize(): void
  start(tickDurationMs: number): void
  dispose(): void
}

const flatRing = (inner: number, outer: number) => {
  const geometry = new RingGeometry(inner, outer, 28)
  geometry.rotateX(-Math.PI / 2)
  return geometry
}

export const createGameRenderer = (canvas: HTMLCanvasElement, map: HexMap): GameRenderer => {
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  const scene = new Scene()
  scene.background = new Color(BACKGROUND)
  scene.add(new AmbientLight(0xa8c4ff, 1.4))
  const sun = new DirectionalLight(0xffffff, 1.6)
  sun.position.set(-30, 60, 20)
  scene.add(sun)

  const terrain = buildTerrainMesh(map)
  scene.add(terrain)

  const instanced = (
    geometry: CylinderGeometry | IcosahedronGeometry | RingGeometry,
    material: MeshLambertMaterial | MeshBasicMaterial,
  ) => {
    const mesh = new InstancedMesh(geometry, material, MAX_INSTANCES)
    mesh.count = 0
    mesh.frustumCulled = false
    scene.add(mesh)
    return mesh
  }

  const unitMesh = instanced(new CylinderGeometry(UNIT_RADIUS * 0.7, UNIT_RADIUS, UNIT_HEIGHT, 6), new MeshLambertMaterial())
  const buildingMesh = instanced(new CylinderGeometry(0.5, 0.55, 1, 6), new MeshLambertMaterial())
  const depositMesh = instanced(new IcosahedronGeometry(0.4), new MeshLambertMaterial())
  const selectionMesh = instanced(flatRing(0.5, 0.62), new MeshBasicMaterial({ color: SELECTION_COLOR }))

  const pingMesh = instanced(flatRing(0.55, 0.7), new MeshBasicMaterial({ color: PING_COLOR }))
  let pingTiles: readonly Axial[] = []

  const markerMaterial = new MeshBasicMaterial({ color: SELECTION_COLOR, transparent: true })
  const marker = new Mesh(flatRing(0.3, 0.42), markerMaterial)
  marker.visible = false
  scene.add(marker)
  let markerStart = 0

  const ghost = new Mesh(flatRing(0.78, 0.9), new MeshBasicMaterial({ color: SELECTION_COLOR }))
  ghost.visible = false
  scene.add(ghost)

  const center = axialToWorld(mapCenter(map))
  const corner = axialToWorld({ q: map.width, r: map.height })
  const iso = createIsoCamera({ minX: 0, maxX: corner.x, minZ: 0, maxZ: corner.z })
  iso.focus(center.x, center.z)

  const raycaster = new Raycaster()
  const pointer = new Vector2()
  const matrix = new Matrix4()
  const rotation = new Quaternion()
  const scale = new Vector3(1, 1, 1)
  const position = new Vector3()
  const color = new Color()

  let snapshot: Snapshot = { tick: 0, camps: [], units: [], buildings: [], deposits: [] }
  let receivedAt = performance.now()
  let tickDuration = 100
  let selectedUnits = new Set<number>()
  let selectedBuilding: number | null = null
  let unitPositions = new Float32Array(0)
  let lastFrame = performance.now()

  let campColorIndexes: readonly number[] = []
  const campColor = (camp: number) => CAMP_COLORS[(campColorIndexes[camp] ?? camp) % CAMP_COLORS.length]!

  const updateRay = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect()
    pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
    raycaster.setFromCamera(pointer, iso.camera)
  }

  const groundAt = (tile: Axial) => tileHeight(map, tileIndex(map, tile))

  const place = (mesh: InstancedMesh, index: number, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    scale.set(sx, sy, sz)
    mesh.setMatrixAt(index, matrix.compose(position.set(x, y, z), rotation, scale))
    scale.set(1, 1, 1)
  }

  const finish = (mesh: InstancedMesh, count: number) => {
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }

  const updateUnits = (alpha: number) => {
    const { units } = snapshot
    if (unitPositions.length < units.length * 3) unitPositions = new Float32Array(units.length * 3)
    let rings = 0
    units.forEach((unit, i) => {
      const pose = unitTilePosition(unit, alpha)
      const { x, z } = axialToWorld(pose)
      const from = groundAt(unit.tile)
      const ground = lerp(from, unit.next ? groundAt(unit.next) : from, pose.progress)
      const look = UNIT_LOOK[unit.kind]
      const y = ground + (UNIT_HEIGHT * look.height) / 2
      unitPositions[i * 3] = x
      unitPositions[i * 3 + 1] = y
      unitPositions[i * 3 + 2] = z
      place(unitMesh, i, x, y, z, look.radius, look.height, look.radius)
      unitMesh.setColorAt(i, color.setHex(campColor(unit.camp)))
      if (selectedUnits.has(unit.id)) place(selectionMesh, rings++, x, ground + 0.03, z, 1, 1, 1)
    })
    finish(unitMesh, units.length)
    return rings
  }

  const updateBuildings = (rings: number) => {
    const { buildings } = snapshot
    buildings.forEach((building, i) => {
      const { x, z } = axialToWorld(building.tile)
      const look = BUILDING_LOOK[building.kind]
      const ground = groundAt(building.tile)
      const total = building.complete ? 1 : Math.max(building.buildProgress / Math.max(BUILDINGS[building.kind].buildTicks, 1), 0.08)
      const height = look.height * (0.3 + 0.7 * total)
      place(buildingMesh, i, x, ground + height / 2, z, look.radius, height, look.radius)
      buildingMesh.setColorAt(i, color.setHex(campColor(building.camp)).multiplyScalar(building.complete ? 1 : UNFINISHED_SHADE))
      if (building.id === selectedBuilding) place(selectionMesh, rings++, x, ground + 0.03, z, 1.7, 1, 1.7)
    })
    finish(buildingMesh, buildings.length)
    return rings
  }

  const updateDeposits = () => {
    const { deposits } = snapshot
    deposits.forEach((deposit, i) => {
      const { x, z } = axialToWorld(deposit.tile)
      const size = 0.55 + 0.6 * Math.min(1, deposit.amount / DEPOSIT_FULL_AMOUNT)
      place(depositMesh, i, x, groundAt(deposit.tile) + 0.3 * size, z, size, size, size)
      depositMesh.setColorAt(i, color.setHex(DEPOSIT_COLORS[deposit.resource]))
    })
    finish(depositMesh, deposits.length)
  }

  const updateMarker = (now: number) => {
    const age = (now - markerStart) / MARKER_DURATION_MS
    marker.visible = age < 1
    if (!marker.visible) return
    markerMaterial.opacity = 1 - age
    marker.scale.setScalar(1 + age)
  }

  const updatePings = (now: number) => {
    const pulse = 1 + 0.6 * ((now % PING_PULSE_MS) / PING_PULSE_MS)
    pingTiles.forEach((tile, i) => {
      const { x, z } = axialToWorld(tile)
      place(pingMesh, i, x, groundAt(tile) + 0.05, z, pulse, 1, pulse)
    })
    finish(pingMesh, pingTiles.length)
  }

  const frame = (now: number) => {
    const deltaSeconds = Math.min((now - lastFrame) / 1000, 0.1)
    lastFrame = now
    iso.update(deltaSeconds)
    const rings = updateBuildings(updateUnits(MathUtils.clamp((now - receivedAt) / tickDuration, 0, 1)))
    finish(selectionMesh, rings)
    updateDeposits()
    updateMarker(now)
    updatePings(now)
    renderer.render(scene, iso.camera)
  }

  const resize = () => {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    renderer.setSize(width, height, false)
    iso.resize(width, height)
  }

  return {
    camera: iso,
    setSnapshot: (next, time) => {
      snapshot = next
      receivedAt = time
    },
    setCampColors: (colorIndexes) => {
      campColorIndexes = colorIndexes
    },
    setPings: (tiles) => {
      pingTiles = tiles.slice(0, MAX_INSTANCES)
    },
    setSelection: ({ units, buildingId }) => {
      selectedUnits = new Set(units)
      selectedBuilding = buildingId
    },
    setGhost: (tile) => {
      ghost.visible = tile !== null
      if (!tile) return
      const { x, z } = axialToWorld(tile)
      ghost.position.set(x, groundAt(tile) + 0.06, z)
    },
    pickTile: (clientX, clientY) => {
      updateRay(clientX, clientY)
      const hit = raycaster.intersectObject(terrain)[0]
      if (!hit) return null
      const tile = worldToAxial(hit.point.x, hit.point.z)
      return tileIndex(map, tile) < 0 ? null : tile
    },
    pickUnit: (clientX, clientY) => {
      updateRay(clientX, clientY)
      const { ray } = raycaster
      let best: number | null = null
      let bestDistance = Number.POSITIVE_INFINITY
      snapshot.units.forEach((unit, i) => {
        position.set(unitPositions[i * 3]!, unitPositions[i * 3 + 1]!, unitPositions[i * 3 + 2]!)
        if (ray.distanceSqToPoint(position) > PICK_RADIUS * PICK_RADIUS) return
        const distance = ray.origin.distanceToSquared(position)
        if (distance >= bestDistance) return
        bestDistance = distance
        best = unit.id
      })
      return best
    },
    pickUnitsInRect: (x0, y0, x1, y1) => {
      const rect = canvas.getBoundingClientRect()
      const [minX, maxX] = [Math.min(x0, x1), Math.max(x0, x1)]
      const [minY, maxY] = [Math.min(y0, y1), Math.max(y0, y1)]
      const inside: number[] = []
      snapshot.units.forEach((unit, i) => {
        position.set(unitPositions[i * 3]!, unitPositions[i * 3 + 1]!, unitPositions[i * 3 + 2]!).project(iso.camera)
        const x = rect.left + ((position.x + 1) / 2) * rect.width
        const y = rect.top + ((1 - position.y) / 2) * rect.height
        if (x >= minX && x <= maxX && y >= minY && y <= maxY) inside.push(unit.id)
      })
      return inside
    },
    showMarker: (tile) => {
      const { x, z } = axialToWorld(tile)
      marker.position.set(x, groundAt(tile) + 0.04, z)
      markerStart = performance.now()
    },
    resize,
    start: (tickDurationMs) => {
      tickDuration = tickDurationMs
      resize()
      renderer.setAnimationLoop(frame)
    },
    dispose: () => {
      renderer.setAnimationLoop(null)
      terrain.geometry.dispose()
      for (const mesh of [unitMesh, buildingMesh, depositMesh, selectionMesh, pingMesh]) mesh.dispose()
      marker.geometry.dispose()
      ghost.geometry.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
