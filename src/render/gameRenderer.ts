import {
  AmbientLight,
  Color,
  CylinderGeometry,
  DirectionalLight,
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
import { CAMP_COLORS } from '../content/campColors'
import { type Axial, axialToWorld, worldToAxial } from '../shared/hex'
import { type HexMap, mapCenter, tileIndex } from '../shared/hexMap'
import type { Snapshot } from '../shared/snapshot'
import { lerp, unitTilePosition } from './interpolation'
import { createIsoCamera, type IsoCamera } from './isoCamera'
import { buildTerrainMesh, tileHeight } from './terrainMesh'

const MAX_UNITS = 512
const UNIT_RADIUS = 0.38
const UNIT_HEIGHT = 0.8
const PICK_RADIUS = 0.55
const BACKGROUND = 0x05080d
const SELECTION_COLOR = 0x7df9ff
const MARKER_DURATION_MS = 700

export interface GameRenderer {
  setSnapshot(snapshot: Snapshot, receivedAt: number): void
  setSelection(ids: readonly number[]): void
  pickTile(clientX: number, clientY: number): Axial | null
  pickUnit(clientX: number, clientY: number): number | null
  pickUnitsInRect(x0: number, y0: number, x1: number, y1: number): number[]
  showMarker(tile: Axial): void
  camera: IsoCamera
  resize(): void
  start(tickDurationMs: number): void
  dispose(): void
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

  const unitMesh = new InstancedMesh(
    new CylinderGeometry(UNIT_RADIUS * 0.7, UNIT_RADIUS, UNIT_HEIGHT, 6),
    new MeshLambertMaterial(),
    MAX_UNITS,
  )
  unitMesh.count = 0
  unitMesh.frustumCulled = false
  scene.add(unitMesh)

  const ringGeometry = new RingGeometry(0.5, 0.62, 28)
  ringGeometry.rotateX(-Math.PI / 2)
  const selectionMesh = new InstancedMesh(ringGeometry, new MeshBasicMaterial({ color: SELECTION_COLOR }), MAX_UNITS)
  selectionMesh.count = 0
  selectionMesh.frustumCulled = false
  scene.add(selectionMesh)

  const markerGeometry = new RingGeometry(0.3, 0.42, 28)
  markerGeometry.rotateX(-Math.PI / 2)
  const markerMaterial = new MeshBasicMaterial({ color: SELECTION_COLOR, transparent: true })
  const marker = new Mesh(markerGeometry, markerMaterial)
  marker.visible = false
  scene.add(marker)
  let markerStart = 0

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

  let snapshot: Snapshot = { tick: 0, units: [] }
  let receivedAt = performance.now()
  let tickDuration = 100
  let selected = new Set<number>()
  let unitPositions = new Float32Array(0)
  let lastFrame = performance.now()

  const updateRay = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect()
    pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
    raycaster.setFromCamera(pointer, iso.camera)
  }

  const heightAt = (tile: Axial, next: Axial | null, progress: number) => {
    const from = tileIndex(map, tile)
    const to = next ? tileIndex(map, next) : from
    return lerp(tileHeight(map, from), tileHeight(map, to), progress)
  }

  const updateUnits = (alpha: number) => {
    const { units } = snapshot
    if (unitPositions.length < units.length * 3) unitPositions = new Float32Array(units.length * 3)
    unitMesh.count = units.length
    let ringCount = 0
    units.forEach((unit, i) => {
      const pose = unitTilePosition(unit, alpha)
      const { x, z } = axialToWorld(pose)
      const ground = heightAt(unit.tile, unit.next, pose.progress)
      unitPositions[i * 3] = x
      unitPositions[i * 3 + 1] = ground + UNIT_HEIGHT / 2
      unitPositions[i * 3 + 2] = z
      position.set(x, ground + UNIT_HEIGHT / 2, z)
      unitMesh.setMatrixAt(i, matrix.compose(position, rotation, scale))
      unitMesh.setColorAt(i, color.setHex(CAMP_COLORS[unit.camp % CAMP_COLORS.length]!))
      if (!selected.has(unit.id)) return
      position.set(x, ground + 0.03, z)
      selectionMesh.setMatrixAt(ringCount++, matrix.compose(position, rotation, scale))
    })
    selectionMesh.count = ringCount
    unitMesh.instanceMatrix.needsUpdate = true
    if (unitMesh.instanceColor) unitMesh.instanceColor.needsUpdate = true
    selectionMesh.instanceMatrix.needsUpdate = true
  }

  const updateMarker = (now: number) => {
    const age = (now - markerStart) / MARKER_DURATION_MS
    marker.visible = age < 1
    if (!marker.visible) return
    markerMaterial.opacity = 1 - age
    marker.scale.setScalar(1 + age)
  }

  const frame = (now: number) => {
    const deltaSeconds = Math.min((now - lastFrame) / 1000, 0.1)
    lastFrame = now
    iso.update(deltaSeconds)
    updateUnits(MathUtils.clamp((now - receivedAt) / tickDuration, 0, 1))
    updateMarker(now)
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
    setSelection: (ids) => {
      selected = new Set(ids)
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
      marker.position.set(x, tileHeight(map, tileIndex(map, tile)) + 0.04, z)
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
      markerGeometry.dispose()
      unitMesh.dispose()
      selectionMesh.dispose()
      renderer.dispose()
    },
  }
}
