const phoneUiActive = () => document.documentElement.classList.contains('phone-ui')

export const isTouchLike = (event: PointerEvent) => event.pointerType === 'touch' || (phoneUiActive() && event.pointerType === 'mouse')
