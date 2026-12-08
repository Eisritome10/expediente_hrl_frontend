import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, type RefObject } from 'react'

gsap.registerPlugin(useGSAP, ScrollTrigger)

const MOTION_OK = '(prefers-reduced-motion: no-preference)'

/**
 * Movimiento de la landing: entrada del hero, ruta y línea de tiempo vinculadas
 * al scroll, conteo de cifras y revelados por intersección. Todo el estado
 * inicial oculto y todas las animaciones viven dentro de `gsap.matchMedia`, de
 * modo que sin preferencia de movimiento no se aplica ningún `gsap.set` ni la
 * clase `is-pending`. `revision` reconstruye los revelados cuando llega el
 * equipo desde la API.
 */
export function useLandingMotion(scope: RefObject<HTMLElement | null>, revision: string): void {
  useGSAP(
    () => {
      const root = scope.current
      if (!root) return

      const mm = gsap.matchMedia()

      mm.add(MOTION_OK, () => {
        // 1.a Entrada del hero, una sola vez al cargar.
        const heroTargets = root.querySelectorAll<HTMLElement>('[data-motion="hero"] [data-enter]')
        if (heroTargets.length > 0) {
          gsap.from(heroTargets, {
            opacity: 0,
            y: 20,
            duration: 1.1,
            stagger: 0.16,
            ease: 'power2.out',
            delay: 0.15,
            clearProps: 'opacity,transform',
          })
        }

        // 1.b Ruta del hero: la línea se dibuja y cada etapa se enciende.
        const routeStops = Array.from(root.querySelectorAll<HTMLElement>('[data-route-stop]'))
        const routeProgress = root.querySelector<SVGLineElement>('[data-route-progress]')
        if (routeProgress) {
          routeStops.forEach((stop) => stop.classList.add('is-pending'))
          gsap.set(routeProgress, { strokeDashoffset: 1 })
          const routeTimeline = gsap.timeline({ delay: 0.9 })
          routeTimeline.to(routeProgress, {
            strokeDashoffset: 0,
            duration: 2.4,
            ease: 'power2.inOut',
            clearProps: 'strokeDashoffset',
          })
          routeStops.forEach((stop, index) => {
            routeTimeline.call(
              () => stop.classList.remove('is-pending'),
              [],
              0.2 + (index / Math.max(1, routeStops.length - 1)) * 2.0,
            )
          })
        }

        // 1.c Conteo de cifras al entrar en viewport.
        const counters = Array.from(root.querySelectorAll<HTMLElement>('[data-count-to]'))
        counters.forEach((counter) => {
          const target = Number(counter.dataset.countTo)
          counter.textContent = '0'
          const state = { v: 0 }
          ScrollTrigger.create({
            trigger: counter,
            start: 'top 88%',
            once: true,
            onEnter: () => {
              gsap.to(state, {
                v: target,
                duration: 2.2,
                ease: 'power3.out',
                onUpdate: () => {
                  counter.textContent = String(Math.round(state.v))
                },
                onComplete: () => {
                  counter.textContent = String(target)
                },
              })
            },
          })
        })

        // 1.d Línea de tiempo por scroll: el progreso sigue a la sección.
        const timeline = root.querySelector<HTMLElement>('[data-timeline]')
        const timelineProgress = root.querySelector<SVGLineElement>('[data-timeline-progress]')
        const timelineSteps = Array.from(root.querySelectorAll<HTMLElement>('[data-timeline-step]'))
        if (timeline && timelineProgress) {
          timelineSteps.forEach((step) => step.classList.add('is-pending'))
          gsap.set(timelineProgress, { strokeDashoffset: 1 })
          const sync = (self: ScrollTrigger): void => {
            timelineSteps.forEach((step, index) => {
              step.classList.toggle('is-pending', self.progress < index / timelineSteps.length)
            })
          }
          gsap.to(timelineProgress, {
            strokeDashoffset: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: timeline,
              start: 'top 70%',
              end: 'bottom 65%',
              scrub: 1,
              onUpdate: sync,
              onRefresh: sync,
            },
          })
        }

        // 1.e Limpieza propia: el estado estático es el estado final.
        return () => {
          routeStops.forEach((stop) => stop.classList.remove('is-pending'))
          timelineSteps.forEach((step) => step.classList.remove('is-pending'))
          counters.forEach((counter) => {
            const finalValue = counter.dataset.countTo
            if (finalValue !== undefined) counter.textContent = finalValue
          })
        }
      })

      document.fonts?.ready.then(() => ScrollTrigger.refresh())

      return () => mm.revert()
    },
    { scope, dependencies: [] },
  )

  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      mm.add(MOTION_OK, () => {
        const root = scope.current
        if (!root) return

        const targets = gsap.utils.toArray<HTMLElement>('[data-reveal]:not([data-revealed])', root)
        if (targets.length === 0) return

        gsap.set(targets, { opacity: 0, y: 18 })

        ScrollTrigger.batch(targets, {
          start: 'top 86%',
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              opacity: 1,
              y: 0,
              duration: 1.0,
              stagger: 0.14,
              ease: 'power2.out',
              overwrite: true,
              clearProps: 'opacity,transform',
              onComplete: () => {
                batch.forEach((element) => element.setAttribute('data-revealed', 'true'))
              },
            }),
        })

        ScrollTrigger.refresh()
      })

      return () => mm.revert()
    },
    { scope, dependencies: [revision], revertOnUpdate: true },
  )

  useEffect(() => {
    const root = scope.current
    if (!root) return

    const onClick = (event: MouseEvent): void => {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      const target = event.target
      if (!(target instanceof Element)) return
      const anchor = target.closest<HTMLAnchorElement>('a[href^="#"]')
      if (!anchor) return
      const href = anchor.getAttribute('href')
      if (!href || href.length <= 1) return
      const destination = document.getElementById(href.slice(1))
      if (!destination) return
      event.preventDefault()
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      destination.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
      history.replaceState(null, '', href)
    }

    root.addEventListener('click', onClick)
    return () => root.removeEventListener('click', onClick)
  }, [scope])
}
