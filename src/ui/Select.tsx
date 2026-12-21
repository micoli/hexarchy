import { type KeyboardEvent, useId, useRef, useState } from 'react'
import { Floating } from './Floating'

interface SelectProps<T extends string> {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  disabled?: boolean
  onPick(value: T): void
}

export const Select = <T extends string>({ label, options, value, disabled = false, onPick }: SelectProps<T>) => {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )

  const show = () => {
    setActive(selectedIndex)
    setOpen(true)
  }
  const pick = (index: number) => {
    const option = options[index]
    setOpen(false)
    if (option) onPick(option.value)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault()
        show()
      }
      return
    }
    if (event.key === 'ArrowDown') setActive((index) => Math.min(options.length - 1, index + 1))
    else if (event.key === 'ArrowUp') setActive((index) => Math.max(0, index - 1))
    else if (event.key === 'Home') setActive(0)
    else if (event.key === 'End') setActive(options.length - 1)
    else if (event.key === 'Enter' || event.key === ' ') pick(active)
    else return
    event.preventDefault()
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="field select-trigger"
        disabled={disabled}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
      >
        <span>{options[selectedIndex]?.label}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <Floating anchor={triggerRef} matchWidth className="select-list" onClose={() => setOpen(false)}>
          <div id={listId} role="listbox" aria-label={label}>
            {options.map((option, index) => (
              <button
                key={option.value}
                id={`${listId}-${index}`}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={option.value === value}
                className={index === active ? 'select-option active' : 'select-option'}
                onMouseEnter={() => setActive(index)}
                onClick={() => pick(index)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </Floating>
      )}
    </>
  )
}
