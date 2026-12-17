import type { ReactElement } from 'react'
import { Grid, Icon, Stack } from '@hrl/core-ui'
import { HERO, HERO_ROUTE_CAPTION, PROCESS_STEPS } from '@/pages/landing/landing-content'

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export function HeroSection(): ReactElement {
  return (
    <section
      id="inicio"
      className="ex-landing__band ex-landing__band--soft ex-landing__hero"
      aria-labelledby="landing-title"
      data-motion="hero"
    >
      <div className="ex-landing__container">
        <Grid className="ex-landing__hero-grid">
          <Stack direction="column" className="ex-landing__hero-copy">
            {/* hrl-nativo: enlaces de ancla/descarga/correo; el kit no tiene Link */}
            <p className="ex-landing__hero-kicker" data-enter>
              {HERO.eyebrow}
            </p>
            <h1 id="landing-title" className="ex-landing__hero-title" data-enter>
              {HERO.title}
            </h1>
            <p className="ex-landing__hero-description" data-enter>
              {HERO.description}
            </p>
            <Stack direction="row" className="ex-landing__hero-actions" data-enter>
              <a className="ex-landing__hero-link" href="#como-funciona">
                Descubre cómo funciona
                <Icon name="sh-arrow-right" size={16} aria-hidden="true" />
              </a>
            </Stack>
          </Stack>

          <div className="ex-landing__route" data-route data-enter>
            <p className="ex-landing__route-caption">{HERO_ROUTE_CAPTION}</p>
            <div className="ex-landing__route-list">
              <svg
                className="ex-landing__route-line"
                width="2"
                height="100%"
                aria-hidden="true"
                focusable="false"
              >
                <line className="ex-landing__route-track" x1="1" y1="0" x2="1" y2="100%" />
                <line
                  className="ex-landing__route-progress"
                  data-route-progress
                  x1="1"
                  y1="0"
                  x2="1"
                  y2="100%"
                  pathLength="1"
                />
              </svg>
              <ol className="ex-landing__route-steps">
                {PROCESS_STEPS.map((step, index) => (
                  <li className="ex-landing__route-stop" data-route-stop key={step.title}>
                    <svg
                      className="ex-landing__route-node"
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <circle className="ex-landing__route-dot" cx="8" cy="8" r="6" />
                    </svg>
                    <span className="ex-landing__route-number" aria-hidden="true">
                      {pad2(index + 1)}
                    </span>
                    <p className="ex-landing__route-title">{step.title}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Grid>
      </div>
    </section>
  )
}
