import type { ReactElement } from 'react'
import { Grid } from '@hrl/core-ui'
import {
  ABOUT,
  ABOUT_DESCRIPTION,
  ABOUT_TITLE,
} from '@/pages/landing/landing-content'
import { SectionHeading } from '@/pages/landing/SectionHeading'

export function AboutSection(): ReactElement {
  return (
    <section
      id="quienes-somos"
      className="ex-landing__band ex-landing__band--soft ex-landing__about"
      aria-labelledby="quienes-somos-title"
    >
      <div className="ex-landing__container">
        <SectionHeading
          id="quienes-somos-title"
          title={ABOUT_TITLE}
          description={ABOUT_DESCRIPTION}
        />

        <ul className="ex-landing__about-list">
          {ABOUT.map((entry) => (
            <Grid
              as="li"
              key={entry.badge}
              className="ex-landing__about-row"
              data-reveal="up"
            >
              {/* hrl-nativo: enlaces de ancla/descarga/correo; el kit no tiene Link */}
              <div className="ex-landing__about-head">
                <p className="ex-landing__about-label">{entry.badge}</p>
                <h3 className="ex-landing__about-title">{entry.title}</h3>
              </div>
              <div className="ex-landing__about-body">
                {entry.paragraphs.map((paragraph, index) => (
                  <p
                    key={`${entry.badge}-${index}`}
                    className="ex-landing__about-copy"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </Grid>
          ))}
        </ul>
      </div>
    </section>
  )
}
