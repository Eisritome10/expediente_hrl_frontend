import { useSyncExternalStore, type JSX } from 'react'
import { ArrowUp } from 'lucide-react'
import { Button } from '@/components/ui/button'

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
    <Button data-slot="scroll-to-top-button" type="button" variant="outline" size="icon"
      className="fixed right-4 bottom-4 z-30 border border-border" aria-label="Volver arriba"
      onClick={() => {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
        document.getElementById('contenido-principal')?.focus({ preventScroll: true })
      }}>
      <ArrowUp aria-hidden="true" />
    </Button>
  )
}
