import { useEffect, useSyncExternalStore } from 'react'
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

const PORTRAIT_QUERY = '(orientation: portrait)'

const subscribePortrait = (onChange: () => void) => {
  const media = window.matchMedia(PORTRAIT_QUERY)
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributeFilter: ['class'] })
  media.addEventListener('change', onChange)
  return () => {
    observer.disconnect()
    media.removeEventListener('change', onChange)
  }
}

const isPhonePortrait = () => document.documentElement.classList.contains(CLASS) && window.matchMedia(PORTRAIT_QUERY).matches

export const usePhonePortrait = () => useSyncExternalStore(subscribePortrait, isPhonePortrait, () => false)
