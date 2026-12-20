import type { IsoCamera } from '../render/isoCamera'

const PAN_SPEED = 14
const WHEEL_ZOOM_STEP = 1.12
const PAN_KEYS: Record<string, [number, number]> = {
  KeyW: [0, 1],
  ArrowUp: [0, 1],
  KeyS: [0, -1],
  ArrowDown: [0, -1],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
}

export const attachCameraInput = (canvas: HTMLCanvasElement, camera: IsoCamera) => {
  const pressed = new Set<string>()
  let dragging = false
  let lastFrame = performance.now()
  let animation = 0

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return
    if (event.code === 'KeyQ') camera.rotate(-1)
    else if (event.code === 'KeyE') camera.rotate(1)
    else if (event.code in PAN_KEYS) pressed.add(event.code)
  }
  const onKeyUp = (event: KeyboardEvent) => pressed.delete(event.code)
  const onWheel = (event: WheelEvent) => {
    event.preventDefault()
    camera.zoomBy(event.deltaY < 0 ? WHEEL_ZOOM_STEP : 1 / WHEEL_ZOOM_STEP)
  }
  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 1) return
    dragging = true
    canvas.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event: PointerEvent) => {
    if (!dragging) return
    camera.pan(-event.movementX * 0.04, event.movementY * 0.04)
  }
  const onPointerUp = (event: PointerEvent) => {
    if (event.button === 1) dragging = false
  }

  const tick = (now: number) => {
    const delta = (now - lastFrame) / 1000
    lastFrame = now
    let right = 0
    let forward = 0
    for (const code of pressed) {
      right += PAN_KEYS[code]![0]
      forward += PAN_KEYS[code]![1]
    }
    if (right !== 0 || forward !== 0) camera.pan(right * PAN_SPEED * delta, forward * PAN_SPEED * delta)
    animation = requestAnimationFrame(tick)
  }
  animation = requestAnimationFrame(tick)

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  canvas.addEventListener('wheel', onWheel, { passive: false })
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerup', onPointerUp)

  return () => {
    cancelAnimationFrame(animation)
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    canvas.removeEventListener('wheel', onWheel)
    canvas.removeEventListener('pointerdown', onPointerDown)
    canvas.removeEventListener('pointermove', onPointerMove)
    canvas.removeEventListener('pointerup', onPointerUp)
  }
}
