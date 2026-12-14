import { type ReactNode, useContext, useEffect } from 'react'
import { Button, Icon, Stack, cx } from '@hrl/core-ui'
import { FocusBackContext } from '@/components/layout/FocusLayout'

export interface WizardFooterProps {
  /** Sin handler => se reserva el hueco (<span aria-hidden>) para conservar la alineación y no se publica retroceso en la barra superior. */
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
  const backContext = useContext(FocusBackContext)

  // En móvil «Anterior» vive en la barra superior de FocusLayout; el pie publica su handler.
  useEffect(() => {
    if (!backContext) return
    if (!onPrevious) {
      backContext.setBack(null)
      return
    }
    backContext.setBack({ onPrevious, disabled: previousDisabled, label: previousLabel })
    return () => backContext.setBack(null)
  }, [backContext, onPrevious, previousDisabled, previousLabel])

  return (
    <Stack
      direction="row"
      wrap
      align="center"
      justify="between"
      gap={2}
      data-slot="wizard-footer"
      className={cx('ex-wizard-footer', backContext !== null && 'ex-wizard-footer--back-in-header')}
    >
      {onPrevious ? (
        <Button
          type="button"
          tone="ghost"
          className="ex-wizard-footer__previous"
          aria-label={previousLabel}
          disabled={previousDisabled}
          onClick={onPrevious}
        >
          <Icon name="sh-chevron" className="ex-icon--back" />
          <span className="ex-wizard-footer__previous-label">{previousLabel}</span>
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
