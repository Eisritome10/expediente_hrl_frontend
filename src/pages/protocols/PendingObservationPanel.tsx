import { useId } from 'react'
import { Alert, Button, Card, Icon, Stack } from '@hrl/core-ui'
import { CIEI_CONTACT_EMAIL } from '@/lib/contact'
import { ObservationList } from '@/pages/protocols/ObservationList'
import { COMMITTEE_NAMES, formatReviewDate } from '@/pages/protocols/protocol-review-labels'
import type { Committee, ProtocolReviewObservation } from '@/types/entities'

/** Forma mínima de un dictamen observado: sirve al detalle admin (con revisor) y al del investigador (sin él). */
export interface PendingObservation {
  committee: Committee
  observations: ProtocolReviewObservation[]
  createdAt: string
  reviewer?: { fullName?: string; username?: string } | null
}

/** Lo primero que ve quien abre un protocolo observado: qué se pidió, de qué tipo, cuándo, y el siguiente paso. */
export function PendingObservationPanel({
  observation,
  onCorrect,
  committeeView = false,
}: {
  observation: PendingObservation | null
  /** Si no se pasa, el investigador no puede corregir y se le indica acudir a la OADI. */
  onCorrect?: () => void
  committeeView?: boolean
}) {
  const titleId = useId()
  return (
    <Card
      title={
        <Stack as="span" direction="row" gap={2} align="center" id={titleId}>
          <Icon name="sh-crit" size={22} />
          {observation ? `${COMMITTEE_NAMES[observation.committee]} dejó observaciones` : 'Observaciones pendientes'}
        </Stack>
      }
      subtitle={observation && <>
        {formatReviewDate(observation.createdAt)}
        {observation.reviewer && ` por ${observation.reviewer.fullName || observation.reviewer.username}`}
      </>}
    >
      <Stack gap={4} className="ex-pending-observation" aria-labelledby={titleId}>
        {observation && observation.observations.length > 0 && (
          <ObservationList observations={observation.observations} />
        )}
        <Alert
          tone="warning"
          action={onCorrect && <Button onClick={onCorrect} icon="sh-pencil">Subsanar corrección</Button>}
        >
          {onCorrect ? (
            'Corrige el expediente según estas observaciones. Al enviar la corrección se subsana esta observación.'
          ) : committeeView ? (
            'La subsanación está pendiente. Un administrador debe realizar la corrección antes de continuar con el dictamen.'
          ) : (
            // hrl-nativo: fragmentos de texto y enlace mailto; el kit no ofrece enlace de correo.
            <>
              <span className="ex-protocol-line">Acércate a la oficina de investigación para corregirlas.</span>
              <span className="ex-protocol-line">
                También puedes comunicarte con el CIEI y/o enviar tus correcciones a{' '}
                <a href={`mailto:${CIEI_CONTACT_EMAIL}`} className="ex-protocol-email">{CIEI_CONTACT_EMAIL}</a>.
              </span>
            </>
          )}
        </Alert>
      </Stack>
    </Card>
  )
}
