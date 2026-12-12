import type { ReactNode } from 'react'
import { Button, Icon, Stack } from '@hrl/core-ui'

export interface WizardFooterProps {
  /** Sin handler => se reserva el hueco (<span aria-hidden>) para conservar la alineación. */
  onPrevious?: () => void
  previousDisabled?: boolean
  /** Texto del botón «Anterior». */
  previousLabel?: string
  /** Región `role="status"` bajo los botones (pistas de subsanación). */
  hint?: ReactNode
  /** Acciones primarias a la derecha (Siguiente/Continuar/Guardar...). */
  children?: ReactNode
}

export function WizardFooter({ onPrevious, previousDisabled, previousLabel = 'Anterior', hint, children }: WizardFooterProps) {
  return (
    <Stack direction="row" wrap align="center" justify="between" gap={2} data-slot="wizard-footer" className="ex-wizard-footer">
      {onPrevious ? (
        <Button type="button" tone="ghost" className="ex-wizard-footer__previous" disabled={previousDisabled} onClick={onPrevious}>
          <Icon name="sh-chevron" className="ex-icon--back" />{previousLabel}
        </Button>
      ) : (
        <span aria-hidden="true" className="ex-wizard-footer__spacer" />
      )}
      {children && (
        <Stack direction="row" wrap align="center" gap={2} className="ex-wizard-footer__actions">
          {children}
        </Stack>
      )}
      {hint && <div role="status" className="ex-wizard-footer__hint">{hint}</div>}
    </Stack>
  )
}
