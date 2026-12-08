import type { ReactElement } from 'react'
import { Stack } from '@hrl/core-ui'
import { STATS_ARIA_LABEL, getLandingStats } from '@/pages/landing/landing-content'

export function StatsBand(): ReactElement {
  return (
    <section className="ex-landing__band ex-landing__band--white ex-landing__stats" aria-label={STATS_ARIA_LABEL}>
      <div className="ex-landing__container">
        {/* hrl-nativo: enlaces de ancla/descarga/correo; el kit no tiene Link */}
        <Stack as="ul" className="ex-landing__stats-list">
          {getLandingStats().map((stat) => (
            <li key={stat.id} className="ex-landing__stat" data-reveal="up">
              <p className="ex-landing__stat-value">
                <span
                  className="ex-landing__stat-number"
                  data-count-to={String(stat.value)}
                  aria-hidden="true"
                >
                  {stat.value}
                </span>
                <span className="ex-landing__sr-only">{stat.value}</span>
              </p>
              <p className="ex-landing__stat-label">{stat.label}</p>
            </li>
          ))}
        </Stack>
      </div>
    </section>
  )
}
