import type { ReactElement } from 'react'
import { Button, Icon, Stack } from '@hrl/core-ui'
import {
  CLOSING_DESCRIPTION,
  CLOSING_TITLE,
  CONTACT_CAPTION,
  CONTACT_EMAIL,
} from '@/pages/landing/landing-content'

export function ClosingSection({
  onLogin,
}: {
  onLogin: () => void
}): ReactElement {
  return (
    <section
      id="ingresar"
      className="ex-landing__band ex-landing__band--deep ex-landing__closing"
      aria-labelledby="cierre-title"
    >
      <div className="ex-landing__container">
        {/* hrl-nativo: enlaces de ancla/descarga/correo; el kit no tiene Link */}
        <h2 id="cierre-title" className="ex-landing__closing-title">
          {CLOSING_TITLE}
        </h2>
        <p className="ex-landing__closing-copy">{CLOSING_DESCRIPTION}</p>

        <Stack direction="row" className="ex-landing__closing-actions">
          <Button
            data-slot="button"
            className="ex-landing__closing-login"
            onClick={onLogin}
          >
            Iniciar sesión
            <Icon
              name="sh-arrow-right"
              size={16}
              className="ex-landing__icon-trailing"
              aria-hidden="true"
            />
          </Button>
        </Stack>

        <div>
          <p className="ex-landing__contact-caption">{CONTACT_CAPTION}</p>
          <a className="ex-landing__email" href={`mailto:${CONTACT_EMAIL}`}>
            <Icon
              name="sh-inbox"
              size={16}
              className="ex-landing__icon-small"
              aria-hidden="true"
            />
            {CONTACT_EMAIL}
          </a>
        </div>
      </div>
    </section>
  )
}
