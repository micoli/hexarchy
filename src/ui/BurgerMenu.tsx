import { type ReactNode, useRef, useState } from 'react'
import { useI18n } from '../i18n/language'
import { Floating } from './Floating'

export const BurgerMenu = ({ children }: { children(close: () => void): ReactNode }) => {
  const { t } = useI18n()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="chip burger"
        aria-label={t.net.menu.open}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        ☰
      </button>
      {open && (
        <Floating anchor={buttonRef} className="burger-list" onClose={() => setOpen(false)}>
          <div role="menu">{children(() => setOpen(false))}</div>
        </Floating>
      )}
    </>
  )
}
