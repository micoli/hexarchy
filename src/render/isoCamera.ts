import { MathUtils, OrthographicCamera } from 'three'

const PITCH = Math.atan(1 / Math.SQRT2)
const BASE_VIEW_HEIGHT = 26
const DISTANCE = 90
const MIN_ZOOM = 0.6
const MAX_ZOOM = 3
const GROUND_STRETCH = 1 / Math.sin(PITCH)
const YAW_STEP = Math.PI / 3
const YAW_OFFSET = Math.PI / 6
const YAW_SMOOTHING = 12

export interface WorldBounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface IsoCamera {
  camera: OrthographicCamera
  rotate(direction: 1 | -1): void
  pan(right: number, forward: number): void
  panByPixels(dx: number, dy: number, viewportHeight: number): void
  zoomBy(factor: number): void
  focus(x: number, z: number): void
  resize(width: number, height: number): void
  update(deltaSeconds: number): void
}

export const createIsoCamera = (bounds: WorldBounds): IsoCamera => {
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 400)
  let aspect = 1
  let step = 0
  let yaw = YAW_OFFSET
  const target = { x: 0, z: 0 }

  const targetYaw = () => step * YAW_STEP + YAW_OFFSET

  const applyProjection = () => {
    camera.left = (-BASE_VIEW_HEIGHT * aspect) / 2
    camera.right = (BASE_VIEW_HEIGHT * aspect) / 2
    camera.top = BASE_VIEW_HEIGHT / 2
    camera.bottom = -BASE_VIEW_HEIGHT / 2
    camera.updateProjectionMatrix()
  }

  const applyPose = () => {
    target.x = MathUtils.clamp(target.x, bounds.minX, bounds.maxX)
    target.z = MathUtils.clamp(target.z, bounds.minZ, bounds.maxZ)
    camera.position.set(
      target.x + Math.sin(yaw) * Math.cos(PITCH) * DISTANCE,
      Math.sin(PITCH) * DISTANCE,
      target.z + Math.cos(yaw) * Math.cos(PITCH) * DISTANCE,
    )
    camera.lookAt(target.x, 0, target.z)
  }

  applyProjection()
  applyPose()

  return {
    camera,
    rotate: (direction) => {
      step += direction
    },
    pan: (right, forward) => {
      const forwardX = -Math.sin(yaw)
      const forwardZ = -Math.cos(yaw)
      target.x += forwardX * forward - forwardZ * right
      target.z += forwardZ * forward + forwardX * right
      applyPose()
    },
    panByPixels: (dx, dy, viewportHeight) => {
      const worldPerPixel = BASE_VIEW_HEIGHT / Math.max(viewportHeight, 1) / camera.zoom
      const forwardX = -Math.sin(yaw)
      const forwardZ = -Math.cos(yaw)
      const right = -dx * worldPerPixel
      const forward = dy * worldPerPixel * GROUND_STRETCH
      target.x += forwardX * forward - forwardZ * right
      target.z += forwardZ * forward + forwardX * right
      applyPose()
    },
    zoomBy: (factor) => {
      camera.zoom = MathUtils.clamp(camera.zoom * factor, MIN_ZOOM, MAX_ZOOM)
      camera.updateProjectionMatrix()
    },
    focus: (x, z) => {
      target.x = x
      target.z = z
      applyPose()
    },
    resize: (width, height) => {
      aspect = width / Math.max(height, 1)
      applyProjection()
    },
    update: (deltaSeconds) => {
      const remaining = targetYaw() - yaw
      if (Math.abs(remaining) < 0.0005) {
        if (yaw === targetYaw()) return
        yaw = targetYaw()
      } else {
        yaw += remaining * Math.min(1, YAW_SMOOTHING * deltaSeconds)
      }
      applyPose()
    },
  }
}
