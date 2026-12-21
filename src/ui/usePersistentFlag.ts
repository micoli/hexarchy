import { useState } from 'react'

const PREFIX = 'hexarchy.ui.'

export const readPersistentFlag = (key: string, initial: boolean) => {
  try {
    const stored = localStorage.getItem(PREFIX + key)
    return stored === null ? initial : stored === '1'
  } catch {
    return initial
  }
}

const write = (key: string, value: boolean) => {
  try {
    localStorage.setItem(PREFIX + key, value ? '1' : '0')
  } catch {
    // Without storage the choice only lasts for this visit.
  }
}

export const usePersistentFlag = (key: string, initial = false) => {
  const [value, setValue] = useState(() => readPersistentFlag(key, initial))
  const toggle = () => {
    const next = !value
    setValue(next)
    write(key, next)
  }
  return [value, toggle] as const
}
