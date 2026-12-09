import { useSyncExternalStore } from 'react'

const DESKTOP_QUERY = '(min-width: 1024px)'
const MOBILE_OR_TOUCH_QUERY = '(max-width: 767px), (pointer: coarse)'

function subscribeQuery(query: string, onChange: () => void) {
  const media = window.matchMedia(query)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function getQuerySnapshot(query: string) {
  return window.matchMedia(query).matches
}

function getServerSnapshot() { return false }

export function useIsDesktop(): boolean {
  return useSyncExternalStore(
    (onChange) => subscribeQuery(DESKTOP_QUERY, onChange),
    () => getQuerySnapshot(DESKTOP_QUERY),
    getServerSnapshot,
  )
}

/** Detecta móvil o pantalla táctil de forma síncrona para evitar teclado automático en modales de selección. */
export function useIsMobileOrTouch(): boolean {
  return useSyncExternalStore(
    (onChange) => subscribeQuery(MOBILE_OR_TOUCH_QUERY, onChange),
    () => getQuerySnapshot(MOBILE_OR_TOUCH_QUERY),
    getServerSnapshot,
  )
}
