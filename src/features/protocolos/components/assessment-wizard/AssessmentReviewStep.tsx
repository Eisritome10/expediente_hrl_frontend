import { useId } from 'react'
import { Alert, Checkbox, Stack } from '@hrl/core-ui'
import { formatInstant } from '@/lib/date-format'
import type { CorrectionSubmission, Protocol, ProtocolReview, SubmissionObservation } from '@/types/entities'
import { SubmissionDataChanges } from '../SubmissionDataChanges'
import type { splitAssessmentScope } from '../submission-assessment-scope'
import { AssessmentFileRow } from './AssessmentFileRow'

export interface AssessmentReviewStepProps {
  protocol: Protocol
  reviews: readonly ProtocolReview[]
  submission: CorrectionSubmission
  observations: readonly SubmissionObservation[]
  split: ReturnType<typeof splitAssessmentScope>
  selectedOptional: ReadonlySet<string>
  onToggleOptional: (id: string, checked: boolean) => void
  busy: boolean
}

/**
 * Contexto compacto del envío: expediente y título, comité y tipo de observación
 * (misma etiqueta que el detalle) y quién lo envió y cuándo. Omite los datos que
 * no estén disponibles, sin inventarlos.
 */
function AssessmentContextCard({
  protocol,
  reviews,
  submission,
  observations,
}: Pick<AssessmentReviewStepProps, 'protocol' | 'reviews' | 'submission' | 'observations'>) {
  const typeNames = new Map<string, string>()
  for (const review of reviews) {
    for (const observation of review.observations) {
      if (observation.id) typeNames.set(observation.id, observation.type?.name ?? 'Observación')
    }
  }

  const labels: string[] = []
  for (const observation of observations) {
    const label = `${observation.committee} · ${typeNames.get(observation.id) ?? 'Observación'}`
    if (!labels.includes(label)) labels.push(label)
  }

  const expedient = protocol.expedientNumber.trim()
  const title = protocol.title.trim()
  const expedientTitle = [expedient ? `N° ${expedient}` : null, title || null].filter(Boolean).join(' · ')

  const submittedBy = submission.submittedBy?.fullName?.trim() || null
  const submittedAt = formatInstant(submission.createdAt, 'datetime')
  const submittedParts = [
    submittedBy ? `Enviado por ${submittedBy}` : null,
    submittedAt === '—' ? null : submittedAt,
  ].filter(Boolean) as string[]

  if (!expedientTitle && labels.length === 0 && submittedParts.length === 0) return null

  return (
    <Stack as="section" gap={2} className="ex-surface" aria-label="Contexto del envío">
      {expedientTitle && <p className="ex-correction-observation__text">{expedientTitle}</p>}

      {labels.length === 1 && <p className="ex-correction-muted">{labels[0]}</p>}
      {labels.length > 1 && (
        <ul className="ex-correction-list">
          {labels.map((label) => <li key={label} className="ex-correction-muted">{label}</li>)}
        </ul>
      )}

      {submittedParts.length > 0 && <p className="ex-correction-metadata">{submittedParts.join(' · ')}</p>}
    </Stack>
  )
}

/**
 * Paso «Revisar»: contexto del envío y una sola tarjeta con lo que pidió el comité
 * y lo que envió el investigador. La decisión se toma con los botones del pie.
 */
export function AssessmentReviewStep({
  protocol,
  reviews,
  submission,
  observations,
  split,
  selectedOptional,
  onToggleOptional,
  busy,
}: AssessmentReviewStepProps) {
  const id = useId()
  const requiredIds = new Set(split.required)
  const isDischarge = submission.kind === 'DISCHARGE'
  const hasInformative = observations.some((observation) => !requiredIds.has(observation.id))
  const requiredObservations = observations.filter((observation) => requiredIds.has(observation.id))
  const informativeObservations = observations.filter((observation) => !requiredIds.has(observation.id))
  const hasDataChanges = (submission.dataChanges?.length ?? 0) > 0

  return (
    <Stack gap={5}>
      <AssessmentContextCard
        protocol={protocol}
        reviews={reviews}
        submission={submission}
        observations={observations}
      />

      <Stack as="section" gap={4} className="ex-surface" aria-labelledby={`${id}-requested`}>
        <Stack gap={3}>
          <h3 id={`${id}-requested`} className="ex-correction-heading">Lo que se pidió</h3>

          {requiredObservations.length === 1 ? (
            <p className="ex-correction-observation__text">{requiredObservations[0]?.text}</p>
          ) : requiredObservations.length > 1 ? (
            <ul className="ex-correction-list">
              {requiredObservations.map((observation) => (
                <li key={observation.id}>
                  <p className="ex-correction-observation__text">{observation.text}</p>
                </li>
              ))}
            </ul>
          ) : null}

          {hasInformative && (
            <Stack gap={2}>
              <h4 className="ex-form-label">Informativas (opcionales)</h4>
              <Stack gap={2}>
                {informativeObservations.map((observation) => (
                  <Checkbox
                    key={observation.id}
                    label={<span>{observation.text}</span>}
                    checked={selectedOptional.has(observation.id)}
                    disabled={busy}
                    onChange={(checked) => onToggleOptional(observation.id, checked)}
                  />
                ))}
              </Stack>
            </Stack>
          )}
        </Stack>

        <Stack gap={3}>
          <h3 className="ex-correction-heading">Lo que envió el investigador</h3>

          {!isDischarge && submission.files.length > 0 && (
            <>
              <h4 className="ex-form-label">Archivos que se agregan o reemplazan</h4>
              <ul className="ex-correction-list">
                {submission.files.map((entry) => (
                  <li className="ex-correction-file" key={entry.id}>
                    <AssessmentFileRow protocolId={protocol.id} entry={entry} />
                  </li>
                ))}
              </ul>
            </>
          )}

          {!isDischarge && hasDataChanges && (
            <Stack gap={2}>
              <h4 className="ex-form-label">Datos propuestos</h4>
              <SubmissionDataChanges submission={submission} />
            </Stack>
          )}

          {!isDischarge && submission.files.length === 0 && !hasDataChanges && (
            <p className="ex-correction-muted">Este envío no agrega ni reemplaza archivos ni propone datos.</p>
          )}

          {isDischarge && (
            <Alert tone="info">
              Al aceptar el descargo, la observación queda corregida sin aplicar archivos ni datos. Si rechazas, indica el motivo para que el investigador vuelva a responder.
            </Alert>
          )}

          {submission.detail.trim() !== '' && (
            <Stack gap={1}>
              <h4 className="ex-form-label">Comentario del investigador</h4>
              <p className="ex-correction-observation__text">{submission.detail}</p>
            </Stack>
          )}
        </Stack>
      </Stack>
    </Stack>
  )
}
