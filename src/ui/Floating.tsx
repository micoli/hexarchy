import { type ReactNode, type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

interface FloatingProps {
  anchor: RefObject<HTMLElement | null>
  matchWidth?: boolean
  className?: string
  onClose(): void
  children: ReactNode
}

export const Floating = ({ anchor, matchWidth = false, className, onClose, children }: FloatingProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const [style, setStyle] = useState<React.CSSProperties>({ visibility: 'hidden' })

  useLayoutEffect(() => {
    const rect = anchor.current?.getBoundingClientRect()
    if (!rect) return
    const rightmost = window.innerWidth - (ref.current?.offsetWidth ?? 0) - 4
    const left = Math.max(0, Math.min(rect.left, rightmost))
    setStyle({ top: rect.bottom + 2, left, minWidth: matchWidth ? rect.width : undefined })
  }, [anchor, matchWidth])

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (ref.current?.contains(target) || anchor.current?.contains(target)) return
      onClose()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onClose)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onClose)
    }
  }, [anchor, onClose])

  return createPortal(
    <div ref={ref} className={className ? `floating ${className}` : 'floating'} style={style}>
      {children}
    </div>,
    document.body,
  )
}
