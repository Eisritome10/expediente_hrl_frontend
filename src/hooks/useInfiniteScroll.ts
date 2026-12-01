import { useEffect } from 'react'

export function useInfiniteScroll(
  target: Element | null,
  { enabled, onIntersect, resetKey }: { enabled: boolean; onIntersect: () => void; resetKey: number },
): void {
  useEffect(() => {
    if (!target || !enabled) return

    let triggered = false
    const observer = new IntersectionObserver((entries) => {
      if (triggered || !entries.some((entry) => entry.isIntersecting)) return
      triggered = true
      observer.disconnect()
      onIntersect()
    }, { root: null, rootMargin: '0px 0px 400px 0px' })

    observer.observe(target)
    return () => observer.disconnect()
  }, [target, enabled, onIntersect, resetKey])
}
