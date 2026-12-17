import { useEffect, useState, type ReactElement } from 'react'
import { Button, Icon, Stack, cx } from '@hrl/core-ui'
import { TeamCard } from '@/pages/landing/TeamCard'
import type { TeamMember } from '@/pages/landing/landing-content'

export function TeamCarousel({ id, members }: { id: string; members: TeamMember[] }): ReactElement {
  const [activeIndex, setActiveIndex] = useState(0)
  // La rotación automática se detiene mientras el usuario mira o navega el carrusel.
  const [paused, setPaused] = useState(false)
  const total = members.length

  useEffect(() => {
    if (total <= 1 || paused) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % total)
    }, 5000)

    return () => window.clearInterval(timer)
  }, [total, paused])

  const previous = () => setActiveIndex((current) => (current - 1 + total) % total)
  const next = () => setActiveIndex((current) => (current + 1) % total)

  return (
    <div className="ex-landing__carousel">
      <Stack
        direction="row"
        className="ex-landing__carousel-stage"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        <div className="ex-landing__carousel-viewport">
          {members.map((member, index) => {
            let offset = index - activeIndex
            if (offset > total / 2) offset -= total
            if (offset < -total / 2) offset += total

            const isCenter = offset === 0
            if (Math.abs(offset) > 1) return null

            return (
              <div
                key={`${id}-member-${index}`}
                aria-hidden={!isCenter}
                inert={!isCenter}
                className={cx(
                  'ex-landing__slide',
                  isCenter ? 'ex-landing__slide--center' : 'ex-landing__slide--neighbor',
                )}
                style={{
                  transform: `translateX(calc(-50% + ${offset * 105}%)) translateY(-50%) scale(${isCenter ? 1 : 0.9})`,
                  opacity: isCenter ? 1 : 0.55,
                  transition: 'transform 900ms cubic-bezier(0.22, 1, 0.36, 1), opacity 700ms ease',
                }}
              >
                <TeamCard member={member} />
              </div>
            )
          })}
        </div>

        {total > 1 && (
          <>
            <Button
              data-slot="button"
              aria-label="Integrante anterior"
              className="ex-landing__carousel-previous"
              onClick={previous}
            >
              <Icon
                name="sh-arrow-right"
                size={20}
                className="ex-landing__previous-icon"
                aria-hidden="true"
              />
            </Button>
            <Button
              data-slot="button"
              aria-label="Siguiente integrante"
              className="ex-landing__carousel-next"
              onClick={next}
            >
              <Icon
                name="sh-arrow-right"
                size={20}
                className="ex-landing__icon-medium"
                aria-hidden="true"
              />
            </Button>
          </>
        )}
      </Stack>

      {total > 1 && (
        <Stack
          direction="row"
          className="ex-landing__carousel-status"
          aria-live="polite"
        >
          <span className="ex-landing__carousel-current">
            {String(activeIndex + 1).padStart(2, '0')}
          </span>
          <div className="ex-landing__progress-track">
            <div
              className="ex-landing__progress-value"
              style={{ width: `${((activeIndex + 1) / total) * 100}%` }}
            />
          </div>
          <span className="ex-landing__carousel-total">{String(total).padStart(2, '0')}</span>
        </Stack>
      )}
    </div>
  )
}
