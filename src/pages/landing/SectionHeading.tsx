import type { ReactElement } from 'react'
import { cx } from '@hrl/core-ui'

export function SectionHeading({
  id,
  title,
  description,
  tone = 'light',
}: {
  id: string
  title: string
  description?: string
  tone?: 'light' | 'dark'
}): ReactElement {
  return (
    <header
      className={cx('ex-landing__heading', tone === 'dark' && 'ex-landing__heading--dark')}
      data-reveal="up"
    >
      {/* hrl-nativo: enlaces de ancla/descarga/correo; el kit no tiene Link */}
      <h2 id={id} className="ex-landing__section-title">
        {title}
      </h2>
      {description && <p className="ex-landing__section-description">{description}</p>}
    </header>
  )
}
