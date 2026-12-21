import { useEffect } from 'react'
import { readPersistentFlag, usePersistentFlag } from './usePersistentFlag'

const KEY = 'phoneUi'
const CLASS = 'phone-ui'
const TOUCH_QUERY = '(pointer: coarse), (max-width: 700px), (max-height: 520px)'

const apply = (forced: boolean) => {
  document.documentElement.classList.toggle(CLASS, forced || window.matchMedia(TOUCH_QUERY).matches)
}

export const initPhoneUi = () => {
  apply(readPersistentFlag(KEY, false))
  window.matchMedia(TOUCH_QUERY).addEventListener('change', () => apply(readPersistentFlag(KEY, false)))
}

export const usePhoneUi = () => {
  const [forced, toggle] = usePersistentFlag(KEY)
  useEffect(() => apply(forced), [forced])
  return [forced, toggle] as const
}
