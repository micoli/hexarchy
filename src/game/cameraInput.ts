import type { IsoCamera } from '../render/isoCamera'

const PAN_SPEED = 14
const LEFT_BUTTON = 0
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

export const attachCameraInput = (canvas: HTMLCanvasElement, camera: IsoCamera, isPanDisabled: () => boolean = () => false) => {
  const pressed = new Set<string>()
  const pointers = new Map<number, { x: number; y: number }>()
  let lastFrame = performance.now()
  let animation = 0

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return
    if (event.code === 'KeyQ') camera.rotate(-1)
    else if (event.code === 'KeyE') camera.rotate(1)
    else if (event.code in PAN_KEYS) pressed.add(event.code)
  }
  const onKeyUp = (event: KeyboardEvent) => {
    pressed.delete(event.code)
  }
  const onBlur = () => {
    pressed.clear()
    pointers.clear()
  }
  const onWheel = (event: WheelEvent) => {
    event.preventDefault()
    camera.zoomBy(event.deltaY < 0 ? WHEEL_ZOOM_STEP : 1 / WHEEL_ZOOM_STEP)
  }
  const pointerSpread = () => {
    const [first, second] = [...pointers.values()]
    return Math.hypot(first!.x - second!.x, first!.y - second!.y)
  }
  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== LEFT_BUTTON) return
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    canvas.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event: PointerEvent) => {
    const previous = pointers.get(event.pointerId)
    if (!previous) return
    const spreadBefore = pointers.size === 2 ? pointerSpread() : 0
    const dx = event.clientX - previous.x
    const dy = event.clientY - previous.y
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointers.size === 1 && isPanDisabled()) return
    if (pointers.size === 1) return camera.panByPixels(dx, dy, canvas.clientHeight)
    if (pointers.size !== 2) return
    camera.panByPixels(dx / 2, dy / 2, canvas.clientHeight)
    const spreadAfter = pointerSpread()
    if (spreadBefore > 0) camera.zoomBy(spreadAfter / spreadBefore)
  }
  const onPointerUp = (event: PointerEvent) => {
    pointers.delete(event.pointerId)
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
  window.addEventListener('blur', onBlur)
  canvas.addEventListener('wheel', onWheel, { passive: false })
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('pointercancel', onPointerUp)

  return () => {
    cancelAnimationFrame(animation)
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    window.removeEventListener('blur', onBlur)
    canvas.removeEventListener('wheel', onWheel)
    canvas.removeEventListener('pointerdown', onPointerDown)
    canvas.removeEventListener('pointermove', onPointerMove)
    canvas.removeEventListener('pointerup', onPointerUp)
    canvas.removeEventListener('pointercancel', onPointerUp)
  }
}
