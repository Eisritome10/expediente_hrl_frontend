import type { ReactElement } from 'react'
import {
  PROCESS_DESCRIPTION,
  PROCESS_STEPS,
  PROCESS_TITLE,
} from '@/pages/landing/landing-content'
import { SectionHeading } from '@/pages/landing/SectionHeading'

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export function ProcessSection(): ReactElement {
  return (
    <section
      id="como-funciona"
      className="ex-landing__band ex-landing__band--deep ex-landing__process"
      aria-labelledby="como-funciona-title"
    >
      <div className="ex-landing__container">
        <SectionHeading
          id="como-funciona-title"
          title={PROCESS_TITLE}
          description={PROCESS_DESCRIPTION}
          tone="dark"
        />

        {/* hrl-nativo: enlaces de ancla/descarga/correo; el kit no tiene Link */}
        <div className="ex-landing__timeline" data-timeline>
          <svg
            className="ex-landing__timeline-line"
            width="2"
            height="100%"
            aria-hidden="true"
            focusable="false"
          >
            <line
              className="ex-landing__timeline-track"
              x1="1"
              y1="0"
              x2="1"
              y2="100%"
            />
            <line
              className="ex-landing__timeline-progress"
              data-timeline-progress
              x1="1"
              y1="0"
              x2="1"
              y2="100%"
              pathLength="1"
            />
          </svg>

          <ol className="ex-landing__timeline-steps">
            {PROCESS_STEPS.map((step, index) => (
              <li
                key={step.title}
                className="ex-landing__timeline-step"
                data-timeline-step
                data-reveal="up"
              >
                <svg
                  className="ex-landing__timeline-node"
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                  focusable="false"
                >
                  <circle className="ex-landing__timeline-dot" cx="8" cy="8" r="6" />
                </svg>
                <div className="ex-landing__timeline-head">
                  <span className="ex-landing__timeline-number" aria-hidden="true">
                    {pad2(index + 1)}
                  </span>
                  <h3 className="ex-landing__timeline-title">{step.title}</h3>
                </div>
                <div className="ex-landing__timeline-body">
                  <p className="ex-landing__timeline-copy">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
