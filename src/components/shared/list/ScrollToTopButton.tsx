import { useSyncExternalStore, type JSX } from 'react'
import { IconButton } from '@hrl/core-ui'

function subscribe(onStoreChange: () => void) {
  window.addEventListener('scroll', onStoreChange, { passive: true })
  return () => window.removeEventListener('scroll', onStoreChange)
}

function getServerSnapshot() {
  return false
}

export function ScrollToTopButton({ threshold = 400 }: { threshold?: number }): JSX.Element | null {
  const visible = useSyncExternalStore(subscribe, () => window.scrollY > threshold, getServerSnapshot)

  if (!visible) return null

  return (
    <IconButton icon="sh-arrow-right" data-slot="scroll-to-top-button"
      className="ex-scroll-top" aria-label="Volver arriba"
      onClick={() => {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
        document.getElementById('contenido-principal')?.focus({ preventScroll: true })
      }} />
  )
}
