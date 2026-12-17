import { useId, type ReactNode } from 'react'
import { Badge, Icon, Stack, cx, type IconName } from '@hrl/core-ui'

interface ReviewRequestCardProps {
  icon: IconName
  title: string
  description: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  summary: string
  error?: string
  hasStoredContent: boolean
  children: ReactNode
}

export function ReviewRequestCard({ icon, title, description, checked, onCheckedChange,
  summary, error, hasStoredContent, children }: ReviewRequestCardProps) {
  const id = useId()
  const invalid = checked && Boolean(error)

  return <section aria-labelledby={`${id}-title`} aria-invalid={invalid}
    className={cx('ex-review-request', invalid && 'ex-review-request--invalid')}>
    {/* hrl-nativo: Switch no reenvía aria-controls, aria-expanded ni las referencias a etiquetas. */}
    <button type="button" role="switch" aria-checked={checked} aria-expanded={checked}
      aria-controls={`${id}-panel`} aria-labelledby={`${id}-title`} aria-invalid={invalid}
      aria-describedby={`${id}-description ${id}-status${invalid ? ` ${id}-error` : ''}`}
      onClick={() => onCheckedChange(!checked)}
      className={cx('ex-review-request__toggle', checked && 'ex-review-request__toggle--checked')}>
      <Icon name={icon} size={20} className="ex-review-request__icon" />
      <Stack as="span" gap={2} className="ex-review-request__text">
        <span id={`${id}-title`} className="ex-review-request__title">{title}</span>
        <span id={`${id}-description`} className="ex-review-request__description">{description}</span>
        <Stack as="span" direction="row" wrap align="center" gap={2} id={`${id}-status`} className="ex-review-request__status">
          <Badge tone="none" label={invalid ? 'Incompleta' : checked ? 'Activada' : 'Desactivada'} />
          {checked && <span>{summary}</span>}
          {!checked && hasStoredContent && <span>Contenido guardado, no se enviará</span>}
        </Stack>
      </Stack>
      <span aria-hidden="true" className={cx('ex-review-request__track', checked && 'ex-review-request__track--checked')}>
        <span className="ex-review-request__thumb" />
      </span>
    </button>
    <div id={`${id}-panel`} hidden={!checked} className="ex-review-request__panel">
      {checked && <Stack gap={3} className="ex-review-request__content">
        {children}
      </Stack>}
    </div>
    <div aria-live="polite" aria-atomic="true">
      {invalid && <p id={`${id}-error`} className="ex-review-request__error">{error}</p>}
    </div>
  </section>
}
