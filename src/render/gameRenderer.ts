import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  IcosahedronGeometry,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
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
import { CELESTIAL_BODIES } from '../content/celestialBodies'
import { UNITS, type UnitId } from '../content/units'
import { type Axial, axialToWorld, worldToAxial } from '../shared/hex'
import { type HexMap, mapCenter, tileIndex } from '../shared/hexMap'
import { type HazardSnapshot, INITIAL_SNAPSHOT, type Snapshot } from '../shared/snapshot'
import { aimHeadings, workHeadings } from './aimHeadings'
import { buildFogMesh, setFogLevels } from './fogMesh'
import { lerp, unitTilePosition } from './interpolation'
import { createIsoCamera, type IsoCamera } from './isoCamera'
import { loadModel } from './modelLibrary'
import { buildTerrainMesh, type TerrainPalette, tileHeight } from './terrainMesh'

const MAX_INSTANCES = 1024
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
const AIR_LIFT = 1.5
const BAR_WIDTH = 0.9
const BAR_HEIGHT = 0.09
const BAR_COLORS = { hp: 0x7df9ff, hpLow: 0xff6b6b, shield: 0x4d8dff, back: 0x021018 }
const LOW_HP = 0.3
const MAX_SHOTS = 128
const SHOT_VISIBLE_MS = 180
const INDIRECT_SHOT_COLOR = 0xffffff
const HAZARD_ALERT_COLOR = 0xffb347
const HAZARD_ACTIVE_COLOR = 0xff6a2b
const HEX_WIDTH = Math.sqrt(3)
const MAX_HAZARDS = 4
const MAX_BLASTS = 16
const BLAST_MS = 600
const BLAST_COLORS = { damage: 0xff6a2b, shield: 0x4d8dff, heal: 0x7bed9f, haste: 0xffffff, illusion: 0xc77dff, spawn: 0xb48cff }
const BURIED_FLATTEN = 0.25
const ILLUSION_TINT = 0.55
const GHOST_BASE_RADIUS = 0.9
const WHITE = new Color(0xffffff)
const UP = new Vector3(0, 1, 0)
const UNIT_MODEL_SCALE = 1.4
const BUILDING_MODEL_SCALE = 0.9
// Models are built with hex corners on their X axis, Cases have theirs on Z.
const BUILDING_MODEL_YAW = Math.PI / 6
const SPINNER_PHASE = 0.7
const SPINNER_RADIANS_PER_MS = 0.04
const MODEL_ROOT = `${import.meta.env.BASE_URL}models`

// A loaded model is drawn by one instanced mesh for its fixed parts and one for the parts tinted with the camp colour.
interface ModelMeshes {
  body: InstancedMesh | null
  team: InstancedMesh | null
  spinners: { mesh: InstancedMesh; pivot: Vector3 }[]
  count: number
}

const UNIT_LOOK: Record<UnitId, { radius: number; height: number }> = {
  worker: { radius: 0.7, height: 0.75 },
  infantry: { radius: 1, height: 1 },
  shooter: { radius: 0.85, height: 1.25 },
  mortar: { radius: 1.1, height: 0.8 },
  drone: { radius: 0.6, height: 0.5 },
  titan: { radius: 1.5, height: 1.9 },
  warden: { radius: 1.1, height: 1.35 },
  gunship: { radius: 1, height: 0.55 },
  skyfortress: { radius: 1.7, height: 0.8 },
  howitzer: { radius: 1.2, height: 0.9 },
  railgun: { radius: 1.2, height: 1.5 },
  trickster: { radius: 0.8, height: 1.2 },
  phantom: { radius: 1.1, height: 1.7 },
  burrower: { radius: 1, height: 0.9 },
  devourer: { radius: 1.5, height: 1.4 },
  swarmling: { radius: 0.55, height: 0.55 },
  spitter: { radius: 0.75, height: 0.9 },
}

const BUILDING_LOOK: Record<BuildingId, { radius: number; height: number }> = {
  hq: { radius: 1.05, height: 1.7 },
  refinery: { radius: 0.8, height: 0.9 },
  barracks: { radius: 0.9, height: 0.7 },
  generator: { radius: 0.6, height: 1.25 },
  shieldGenerator: { radius: 0.7, height: 1.1 },
  airfield: { radius: 1, height: 0.5 },
  siegeWorks: { radius: 1, height: 0.9 },
  mirageSpire: { radius: 0.5, height: 1.9 },
  burrowDen: { radius: 1, height: 0.45 },
  hive: { radius: 0.95, height: 1.1 },
}

export interface RenderSelection {
  units: readonly number[]
  buildingId: number | null
}

export interface GameRenderer {
  camera: IsoCamera
  setSnapshot(snapshot: Snapshot, receivedAt: number): void
  // Null when the whole map is shown.
  setFog(visible: Uint8Array | null, explored: Uint8Array | null): void
  setCampColors(colorIndexes: readonly number[]): void
  setPings(tiles: readonly Axial[]): void
  setSelection(selection: RenderSelection): void
  // `radius` in Cases previews the reach of an active Capacité; without it the ghost marks a building site.
  setGhost(tile: Axial | null, radius?: number): void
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

export interface WorldLook {
  palette?: TerrainPalette
  background?: number
}

export const createGameRenderer = (canvas: HTMLCanvasElement, map: HexMap, look: WorldLook = {}): GameRenderer => {
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  const scene = new Scene()
  scene.background = new Color(look.background ?? BACKGROUND)
  scene.add(new AmbientLight(0xa8c4ff, 1.4))
  const sun = new DirectionalLight(0xffffff, 1.6)
  sun.position.set(-30, 60, 20)
  scene.add(sun)

  const terrain = buildTerrainMesh(map, look.palette)
  scene.add(terrain)
  const fog = buildFogMesh(map)
  scene.add(fog.mesh)

  const instanced = (geometry: BufferGeometry, material: MeshLambertMaterial | MeshBasicMaterial) => {
    const mesh = new InstancedMesh(geometry, material, MAX_INSTANCES)
    mesh.count = 0
    mesh.frustumCulled = false
    scene.add(mesh)
    return mesh
  }

  let disposed = false
  const unitModels = new Map<UnitId, ModelMeshes>()
  const buildingModels = new Map<BuildingId, ModelMeshes>()
  const loadModels = <Id extends string>(ids: readonly Id[], folder: string, into: Map<Id, ModelMeshes>) =>
    ids.forEach((id) => {
      loadModel(`${MODEL_ROOT}/${folder}/${id}.glb`)
        .then(({ body, team, spinners, material }) => {
          if (disposed) return
          const build = (geometry: typeof body) => (geometry ? instanced(geometry, material) : null)
          into.set(id, {
            body: build(body),
            team: build(team),
            spinners: spinners.map(({ geometry, pivot }) => ({ mesh: instanced(geometry, material), pivot })),
            count: 0,
          })
        })
        .catch(() => {})
    })

  const unitMesh = instanced(new CylinderGeometry(UNIT_RADIUS * 0.7, UNIT_RADIUS, UNIT_HEIGHT, 6), new MeshLambertMaterial())
  const buildingMesh = instanced(new CylinderGeometry(0.5, 0.55, 1, 6), new MeshLambertMaterial())
  loadModels(Object.keys(UNITS) as UnitId[], 'units', unitModels)
  loadModels(Object.keys(BUILDINGS) as BuildingId[], 'buildings', buildingModels)
  const depositMesh = instanced(new IcosahedronGeometry(0.4), new MeshLambertMaterial())
  const selectionMesh = instanced(flatRing(0.5, 0.62), new MeshBasicMaterial({ color: SELECTION_COLOR }))

  const barBackMesh = instanced(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({ color: BAR_COLORS.back, depthTest: false, transparent: true }),
  )
  const barFillMesh = instanced(new PlaneGeometry(1, 1), new MeshBasicMaterial({ depthTest: false }))
  barBackMesh.renderOrder = 10
  barFillMesh.renderOrder = 11

  const shotPositions = new Float32Array(MAX_SHOTS * 6)
  const shotColors = new Float32Array(MAX_SHOTS * 6)
  const shotGeometry = new BufferGeometry()
  shotGeometry.setAttribute('position', new BufferAttribute(shotPositions, 3))
  shotGeometry.setAttribute('color', new BufferAttribute(shotColors, 3))
  shotGeometry.setDrawRange(0, 0)
  const shotLines = new LineSegments(shotGeometry, new LineBasicMaterial({ vertexColors: true }))
  shotLines.frustumCulled = false
  scene.add(shotLines)

  const hazardFills: Mesh[] = []
  const hazardRings: Mesh[] = []
  for (let i = 0; i < MAX_HAZARDS; i++) {
    const fill = new Mesh(
      new CircleGeometry(1, 48).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ transparent: true, opacity: 0.22, depthWrite: false }),
    )
    const ring = new Mesh(flatRing(0.94, 1), new MeshBasicMaterial({ transparent: true, depthWrite: false }))
    fill.visible = false
    ring.visible = false
    scene.add(fill, ring)
    hazardFills.push(fill)
    hazardRings.push(ring)
  }
  let hazards: readonly HazardSnapshot[] = []

  const blastRings: Mesh[] = []
  for (let i = 0; i < MAX_BLASTS; i++) {
    const ring = new Mesh(flatRing(0.9, 1), new MeshBasicMaterial({ transparent: true, depthWrite: false }))
    ring.visible = false
    scene.add(ring)
    blastRings.push(ring)
  }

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
  const yawRotation = new Quaternion()
  const spinnerMatrix = new Matrix4()
  const pivotMatrix = new Matrix4()
  const spinMatrix = new Matrix4()
  let spin = 0
  const scale = new Vector3(1, 1, 1)
  const position = new Vector3()
  const right = new Vector3()
  const barRotation = new Quaternion()
  let barCount = 0
  const color = new Color()
  const bodyShade = new Color()

  let snapshot: Snapshot = INITIAL_SNAPSHOT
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

  const placeModel = (
    model: ModelMeshes,
    x: number,
    y: number,
    z: number,
    yaw: number,
    sx: number,
    sy: number,
    sz: number,
    teamColor: Color,
    bodyColor: Color,
  ) => {
    const index = model.count++
    matrix.compose(position.set(x, y, z), yawRotation.setFromAxisAngle(UP, yaw), scale.set(sx, sy, sz))
    scale.set(1, 1, 1)
    for (const [mesh, tint] of [
      [model.body, bodyColor],
      [model.team, teamColor],
    ] as const) {
      if (!mesh) continue
      mesh.setMatrixAt(index, matrix)
      mesh.setColorAt(index, tint)
      mesh.count = index + 1
    }
    for (const { mesh, pivot } of model.spinners) {
      spinnerMatrix
        .copy(matrix)
        .multiply(pivotMatrix.makeTranslation(pivot))
        .multiply(spinMatrix.makeRotationY(spin + index * SPINNER_PHASE))
      mesh.setMatrixAt(index, spinnerMatrix)
      mesh.setColorAt(index, bodyColor)
      mesh.count = index + 1
    }
  }

  const resetModels = (models: Map<unknown, ModelMeshes>) => {
    for (const model of models.values()) {
      model.count = 0
      for (const mesh of [model.body, model.team, ...model.spinners.map(({ mesh }) => mesh)]) if (mesh) mesh.count = 0
    }
  }

  const flushModels = (models: Map<unknown, ModelMeshes>) => {
    for (const { body, team, spinners } of models.values())
      for (const mesh of [body, team, ...spinners.map(({ mesh }) => mesh)]) {
        if (!mesh) continue
        mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      }
  }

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

  const placeBar = (x: number, y: number, z: number, ratio: number, fill: number | null) => {
    scale.set(BAR_WIDTH + 0.04, BAR_HEIGHT + 0.04, 1)
    barBackMesh.setMatrixAt(barCount, matrix.compose(position.set(x, y, z), barRotation, scale))
    if (fill !== null) {
      const width = BAR_WIDTH * Math.max(ratio, 0.02)
      right
        .set(1, 0, 0)
        .applyQuaternion(barRotation)
        .multiplyScalar(-(BAR_WIDTH - width) / 2)
      scale.set(width, BAR_HEIGHT, 1)
      barFillMesh.setMatrixAt(barCount, matrix.compose(position.set(x + right.x, y + right.y + 0.001, z + right.z), barRotation, scale))
      barFillMesh.setColorAt(barCount, color.setHex(fill))
    } else {
      scale.set(0, 0, 0)
      barFillMesh.setMatrixAt(barCount, matrix.compose(position, barRotation, scale))
    }
    scale.set(1, 1, 1)
    barCount += 1
  }

  // Health and shield bars only show on hurt or selected entities, to keep a big army readable.
  const drawBars = (x: number, y: number, z: number, hp: number, shield: number | null, selected: boolean) => {
    if (barCount >= MAX_INSTANCES - 2) return
    const hurt = hp < 1 || (shield !== null && shield < 1)
    if (!hurt && !selected) return
    placeBar(x, y, z, hp, hp < LOW_HP ? BAR_COLORS.hpLow : BAR_COLORS.hp)
    if (shield !== null) placeBar(x, y + BAR_HEIGHT * 2.2, z, shield, BAR_COLORS.shield)
  }

  const updateShots = (now: number) => {
    const age = now - receivedAt
    const shots = age < SHOT_VISIBLE_MS ? snapshot.shots.slice(0, MAX_SHOTS) : []
    shots.forEach((shot, i) => {
      const from = axialToWorld(shot.from)
      const to = axialToWorld(shot.to)
      const lift = (tile: Axial) => groundAt(tile) + 0.7
      shotPositions.set([from.x, lift(shot.from), from.z, to.x, lift(shot.to), to.z], i * 6)
      color.setHex(shot.indirect ? INDIRECT_SHOT_COLOR : campColor(shot.camp))
      shotColors.set([color.r, color.g, color.b, color.r, color.g, color.b], i * 6)
    })
    shotGeometry.setDrawRange(0, shots.length * 2)
    shotGeometry.attributes.position!.needsUpdate = true
    shotGeometry.attributes.color!.needsUpdate = true
  }

  const updateHazards = (now: number) => {
    hazardFills.forEach((fill, i) => {
      const ring = hazardRings[i]!
      const hazard = hazards[i]
      fill.visible = ring.visible = hazard !== undefined
      if (!hazard) return
      const { x, z } = axialToWorld(hazard.tile)
      const radius = (hazard.radius + 0.5) * HEX_WIDTH
      const active = hazard.phase === 'active'
      const hue =
        CELESTIAL_BODIES.find((body) => body.hazard.id === hazard.kind)?.hazard.color ?? (active ? HAZARD_ACTIVE_COLOR : HAZARD_ALERT_COLOR)
      ;(fill.material as MeshBasicMaterial).color.setHex(hue)
      ;(ring.material as MeshBasicMaterial).color.setHex(hue)
      fill.visible = active
      const pulse = active ? 1 : 0.5 + 0.5 * Math.abs(Math.sin(now / 250))
      ;(ring.material as MeshBasicMaterial).opacity = pulse
      const y = groundAt(hazard.tile) + 0.08
      fill.position.set(x, y, z)
      ring.position.set(x, y + 0.01, z)
      fill.scale.setScalar(radius)
      ring.scale.setScalar(radius)
    })
  }

  const updateBlasts = (now: number) => {
    const age = (now - receivedAt) / BLAST_MS
    blastRings.forEach((ring, i) => {
      const blast = age < 1 ? snapshot.blasts[i] : undefined
      ring.visible = blast !== undefined
      if (!blast) return
      const { x, z } = axialToWorld(blast.tile)
      ring.position.set(x, groundAt(blast.tile) + 0.1, z)
      ring.scale.setScalar((blast.radius + 0.5) * HEX_WIDTH * (0.4 + 0.6 * age))
      const material = ring.material as MeshBasicMaterial
      material.color.setHex(BLAST_COLORS[blast.kind])
      material.opacity = 1 - age
    })
  }

  const headings = new Map<number, number>()
  const headingOf = (unit: Snapshot['units'][number], x: number, z: number) => {
    if (unit.next) {
      const target = axialToWorld(unit.next)
      if (Math.hypot(target.x - x, target.z - z) > 0.01) headings.set(unit.id, Math.atan2(target.x - x, target.z - z))
    }
    return headings.get(unit.id) ?? 0
  }

  const updateUnits = (alpha: number) => {
    const { units } = snapshot
    resetModels(unitModels)
    unitMesh.count = 0
    workHeadings(headings, units)
    aimHeadings(headings, snapshot.shots)
    if (headings.size > units.length * 2 + 64) {
      const alive = new Set(units.map((unit) => unit.id))
      for (const id of headings.keys()) if (!alive.has(id)) headings.delete(id)
    }
    if (unitPositions.length < units.length * 3) unitPositions = new Float32Array(units.length * 3)
    let rings = 0
    units.forEach((unit, i) => {
      const pose = unitTilePosition(unit, alpha)
      const { x, z } = axialToWorld(pose)
      const from = groundAt(unit.tile)
      const ground = lerp(from, unit.next ? groundAt(unit.next) : from, pose.progress)
      const look = UNIT_LOOK[unit.kind]
      const lift = UNITS[unit.kind].layer === 'air' ? AIR_LIFT : 0
      const y = ground + lift + (UNIT_HEIGHT * look.height) / 2
      unitPositions[i * 3] = x
      unitPositions[i * 3 + 1] = y
      unitPositions[i * 3 + 2] = z
      const flatten = unit.burrowed ? BURIED_FLATTEN : 1
      color.setHex(campColor(unit.camp))
      if (unit.illusion) color.lerp(WHITE, ILLUSION_TINT)
      const model = unitModels.get(unit.kind)
      if (model) {
        const size = UNIT_MODEL_SCALE * (0.6 + 0.4 * look.radius)
        placeModel(model, x, ground + lift, z, headingOf(unit, x, z), size, size * flatten, size, color, WHITE)
      } else {
        const index = unitMesh.count++
        place(unitMesh, index, x, ground + (UNIT_HEIGHT * look.height * flatten) / 2, z, look.radius, look.height * flatten, look.radius)
        unitMesh.setColorAt(index, color)
      }
      const def = UNITS[unit.kind]
      drawBars(
        x,
        y + (UNIT_HEIGHT * look.height) / 2 + 0.35,
        z,
        unit.hp / def.hp,
        def.shield > 0 ? unit.shield / def.shield : null,
        selectedUnits.has(unit.id),
      )
      if (selectedUnits.has(unit.id)) place(selectionMesh, rings++, x, ground + 0.03, z, 1, 1, 1)
    })
    finish(unitMesh, unitMesh.count)
    flushModels(unitModels)
    return rings
  }

  const updateBuildings = (rings: number) => {
    const { buildings } = snapshot
    resetModels(buildingModels)
    buildingMesh.count = 0
    buildings.forEach((building) => {
      const { x, z } = axialToWorld(building.tile)
      const look = BUILDING_LOOK[building.kind]
      const ground = groundAt(building.tile)
      const total = building.complete ? 1 : Math.max(building.buildProgress / Math.max(BUILDINGS[building.kind].buildTicks, 1), 0.08)
      const height = look.height * (0.3 + 0.7 * total)
      const shade = building.complete ? 1 : UNFINISHED_SHADE
      color.setHex(campColor(building.camp)).multiplyScalar(shade)
      const model = buildingModels.get(building.kind)
      if (model) {
        const growth = 0.3 + 0.7 * total
        placeModel(
          model,
          x,
          ground,
          z,
          BUILDING_MODEL_YAW,
          BUILDING_MODEL_SCALE,
          BUILDING_MODEL_SCALE * growth,
          BUILDING_MODEL_SCALE,
          color,
          bodyShade.setScalar(shade),
        )
      } else {
        const index = buildingMesh.count++
        place(buildingMesh, index, x, ground + height / 2, z, look.radius, height, look.radius)
        buildingMesh.setColorAt(index, color)
      }
      const def = BUILDINGS[building.kind]
      drawBars(
        x,
        ground + height + 0.4,
        z,
        building.hp / def.hp,
        def.shield > 0 ? building.shield / def.shield : null,
        building.id === selectedBuilding,
      )
      if (building.id === selectedBuilding) place(selectionMesh, rings++, x, ground + 0.03, z, 1.7, 1, 1.7)
    })
    finish(buildingMesh, buildingMesh.count)
    flushModels(buildingModels)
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
    spin = now * SPINNER_RADIANS_PER_MS
    iso.update(deltaSeconds)
    barCount = 0
    barRotation.copy(iso.camera.quaternion)
    const rings = updateBuildings(updateUnits(MathUtils.clamp((now - receivedAt) / tickDuration, 0, 1)))
    finish(selectionMesh, rings)
    finish(barBackMesh, barCount)
    finish(barFillMesh, barCount)
    updateShots(now)
    updateHazards(now)
    updateBlasts(now)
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
      hazards = next.hazards
    },
    setFog: (visible, explored) => {
      if (!visible || !explored) {
        fog.mesh.visible = false
        return
      }
      fog.mesh.visible = true
      setFogLevels(fog, visible, explored)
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
    setGhost: (tile, radius) => {
      ghost.visible = tile !== null
      if (!tile) return
      ghost.scale.setScalar(radius === undefined ? 1 : ((radius + 0.5) * HEX_WIDTH) / GHOST_BASE_RADIUS)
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
      disposed = true
      renderer.setAnimationLoop(null)
      for (const { body, team, spinners } of [...unitModels.values(), ...buildingModels.values()])
        for (const mesh of [body, team, ...spinners.map(({ mesh }) => mesh)]) {
          mesh?.geometry.dispose()
          mesh?.dispose()
        }
      terrain.geometry.dispose()
      for (const mesh of [unitMesh, buildingMesh, depositMesh, selectionMesh, pingMesh, barBackMesh, barFillMesh]) mesh.dispose()
      fog.mesh.geometry.dispose()
      shotGeometry.dispose()
      marker.geometry.dispose()
      ghost.geometry.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
