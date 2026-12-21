import type { IsoCamera } from '../render/isoCamera'
import { isTouchLike } from './touchMode'

const PAN_SPEED = 14
const MIDDLE_BUTTON = 1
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
  const touches = new Map<number, { x: number; y: number }>()
  let dragging = false
  let spaceHeld = false
  let lastFrame = performance.now()
  let animation = 0

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return
    if (event.code === 'Space') spaceHeld = true
    if (event.code === 'KeyQ') camera.rotate(-1)
    else if (event.code === 'KeyE') camera.rotate(1)
    else if (event.code in PAN_KEYS) pressed.add(event.code)
  }
  const onKeyUp = (event: KeyboardEvent) => {
    if (event.code === 'Space') spaceHeld = false
    pressed.delete(event.code)
  }
  const onBlur = () => {
    spaceHeld = false
    pressed.clear()
  }
  const onWheel = (event: WheelEvent) => {
    event.preventDefault()
    camera.zoomBy(event.deltaY < 0 ? WHEEL_ZOOM_STEP : 1 / WHEEL_ZOOM_STEP)
  }
  const isMouseDragStart = (event: PointerEvent) => event.button === MIDDLE_BUTTON || (event.button === LEFT_BUTTON && spaceHeld)
  const touchSpread = () => {
    const [first, second] = [...touches.values()]
    return Math.hypot(first!.x - second!.x, first!.y - second!.y)
  }
  const onPointerDown = (event: PointerEvent) => {
    if (isTouchLike(event) && !(spaceHeld || event.button === MIDDLE_BUTTON)) {
      touches.set(event.pointerId, { x: event.clientX, y: event.clientY })
      canvas.setPointerCapture(event.pointerId)
      return
    }
    if (!isMouseDragStart(event)) return
    event.stopImmediatePropagation()
    dragging = true
    canvas.setPointerCapture(event.pointerId)
  }
  const onTouchMove = (event: PointerEvent) => {
    const previous = touches.get(event.pointerId)
    if (!previous) return
    const spreadBefore = touches.size === 2 ? touchSpread() : 0
    const dx = event.clientX - previous.x
    const dy = event.clientY - previous.y
    touches.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (touches.size === 1 && isPanDisabled()) return
    if (touches.size === 1) return camera.panByPixels(dx, dy, canvas.clientHeight)
    if (touches.size !== 2) return
    camera.panByPixels(dx / 2, dy / 2, canvas.clientHeight)
    const spreadAfter = touchSpread()
    if (spreadBefore > 0) camera.zoomBy(spreadAfter / spreadBefore)
  }
  const onPointerMove = (event: PointerEvent) => {
    if (touches.has(event.pointerId)) return onTouchMove(event)
    if (!dragging) return
    event.stopImmediatePropagation()
    camera.panByPixels(event.movementX, event.movementY, canvas.clientHeight)
  }
  const onPointerUp = (event: PointerEvent) => {
    if (touches.has(event.pointerId)) {
      touches.delete(event.pointerId)
      return
    }
    if (!dragging) return
    event.stopImmediatePropagation()
    dragging = false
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
