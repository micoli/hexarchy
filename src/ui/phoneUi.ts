import { useSyncExternalStore } from 'react'

const CLASS = 'phone-ui'
const TOUCH_QUERY = '(pointer: coarse), (max-width: 700px), (max-height: 520px)'

const apply = (matches: boolean) => {
  document.documentElement.classList.toggle(CLASS, matches)
}

export const initPhoneUi = () => {
  const media = window.matchMedia(TOUCH_QUERY)
  apply(media.matches)
  media.addEventListener('change', () => apply(media.matches))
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
