import { useEffect, useState } from 'react'

/**
 * Devuelve el id de la sección visible más reciente dentro de la franja central
 * del viewport, o `null` si ninguna lo está. No depende de GSAP ni de
 * `prefers-reduced-motion`: solo lee la posición del scroll.
 */
export function useActiveSection(ids: string[]): string | null {
  const [activeId, setActiveId] = useState<string | null>(null)
  const key = ids.join('|')
  const hasObserver = typeof IntersectionObserver !== 'undefined'

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return

    const elements = key
      .split('|')
      .filter(Boolean)
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null)

    if (elements.length === 0) return

    const visible = new Map<string, number>()

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) visible.set(entry.target.id, performance.now())
          else visible.delete(entry.target.id)
        })

        let latest: string | null = null
        let latestTime = -1
        visible.forEach((time, id) => {
          if (time > latestTime) {
            latestTime = time
            latest = id
          }
        })
        setActiveId(latest)
      },
      { rootMargin: '-35% 0px -55% 0px' },
    )

    elements.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [key])

  if (!hasObserver || activeId === null) return null
  return ids.includes(activeId) ? activeId : null
}
