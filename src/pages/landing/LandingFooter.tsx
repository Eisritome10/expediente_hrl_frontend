import type { ReactElement } from 'react'
import { Stack } from '@hrl/core-ui'
import {
  COPYRIGHT_TEXT,
  HOSPITAL_NAME,
  SYSTEM_NAME,
} from '@/pages/landing/landing-content'

export function LandingFooter(): ReactElement {
  return (
    <footer className="ex-landing__footer">
      <div className="ex-landing__container">
        <Stack direction="row" className="ex-landing__footer-inner">
          <Stack direction="row" className="ex-landing__footer-brand">
            <span className="ex-landing__footer-logo">
              <img
                src="/icono-hrl.png"
                alt="Hospital Regional de Loreto"
                className="ex-landing__footer-image"
              />
            </span>
            {/* hrl-nativo: enlaces de ancla/descarga/correo; el kit no tiene Link */}
            <div>
              <p className="ex-landing__footer-title">{SYSTEM_NAME}</p>
              <p className="ex-landing__footer-hospital">{HOSPITAL_NAME}</p>
            </div>
          </Stack>

          <div className="ex-landing__copyright">{COPYRIGHT_TEXT}</div>
        </Stack>
      </div>
    </footer>
  )
}
