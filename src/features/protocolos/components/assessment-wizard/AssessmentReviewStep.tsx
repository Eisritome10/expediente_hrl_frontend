import { useId } from 'react'
import { Alert, Checkbox, Stack } from '@hrl/core-ui'
import { formatInstant } from '@/lib/date-format'
import type { CorrectionSubmission, Protocol, ProtocolReview, SubmissionObservation } from '@/types/entities'
import { SubmissionDataChanges } from '../SubmissionDataChanges'
import { SubmissionFilesReview } from '../SubmissionFilesReview'
import type { splitAssessmentScope } from '../submission-assessment-scope'

export interface AssessmentReviewStepProps {
  protocol: Protocol
  reviews: readonly ProtocolReview[]
  submission: CorrectionSubmission
  observations: readonly SubmissionObservation[]
  split: ReturnType<typeof splitAssessmentScope>
  selectedOptional: ReadonlySet<string>
  onToggleOptional: (id: string, checked: boolean) => void
  busy: boolean
  fileSection?: 'all' | 'replace' | 'add'
}

/**
 * Agrupa/deduplica observaciones requeridas por `groupId` (si existe en las
 * revisiones) o por texto normalizado, evitando repetir párrafos idénticos cuando
 * una observación fue dividida en múltiples documentos.
 */
function deduplicateObservations(
  observations: readonly SubmissionObservation[],
  reviews: readonly ProtocolReview[],
): SubmissionObservation[] {
  const groupByObsId = new Map<string, string>()
  for (const review of reviews) {
    for (const obs of review.observations) {
      if (obs.id && obs.groupId) groupByObsId.set(obs.id, obs.groupId)
    }
  }

  const seenGroups = new Set<string>()
  const seenTexts = new Set<string>()
  const unique: SubmissionObservation[] = []

  for (const observation of observations) {
    const groupId = groupByObsId.get(observation.id)
    const normalizedText = observation.text.trim().replace(/\s+/g, ' ')
    if (groupId && seenGroups.has(groupId)) continue
    if (normalizedText && seenTexts.has(normalizedText)) continue
    if (groupId) seenGroups.add(groupId)
    if (normalizedText) seenTexts.add(normalizedText)
    unique.push(observation)
  }

  return unique
}

/**
 * Contexto compacto del envío: título del protocolo, comité y tipo de
 * observación (misma etiqueta que el detalle) y quién lo envió y cuándo. Omite
 * los datos que no estén disponibles, sin inventarlos.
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

  const title = protocol.title.trim()

  const submittedBy = submission.submittedBy?.fullName?.trim() || null
  const submittedAt = formatInstant(submission.createdAt, 'datetime')
  const submittedParts = [
    submittedBy ? `Enviado por ${submittedBy}` : null,
    submittedAt === '—' ? null : submittedAt,
  ].filter(Boolean) as string[]

  if (!title && labels.length === 0 && submittedParts.length === 0) return null

  return (
    <Stack as="section" gap={2} className="ex-surface" aria-label="Contexto del envío">
      {title && <p className="ex-correction-observation__text">{title}</p>}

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
 * Paso «Revisar»: contexto del envío, tarjeta destacada con lo que pidió el
 * comité y tarjeta separada con lo que envió el investigador. La decisión se
 * toma con los botones del pie.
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
  fileSection = 'all',
}: AssessmentReviewStepProps) {
  const id = useId()
  const requiredIds = new Set(split.required)
  const isDischarge = submission.kind === 'DISCHARGE'
  const hasInformative = observations.some((observation) => !requiredIds.has(observation.id))
  const requiredObservations = deduplicateObservations(
    observations.filter((observation) => requiredIds.has(observation.id)),
    reviews,
  )
  const informativeObservations = observations.filter((observation) => !requiredIds.has(observation.id))
  const hasDataChanges = (submission.dataChanges?.length ?? 0) > 0
  const replacedFiles = submission.files.filter((entry) => entry.action === 'REPLACE')
  const addedFiles = submission.files.filter((entry) => entry.action === 'ADD')
  const legacyFiles = submission.files.filter((entry) => entry.action === 'LEGACY')
  const showFileGroups = replacedFiles.length > 0 && addedFiles.length > 0

  return (
    <Stack gap={5}>
      {fileSection !== 'add' && (
        <>
          <AssessmentContextCard
            protocol={protocol}
            reviews={reviews}
            submission={submission}
            observations={observations}
          />

          <Stack as="section" gap={3} className="ex-correction-observations-summary" aria-labelledby={`${id}-requested`}>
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
        </>
      )}

      <Stack as="section" gap={3} className="ex-surface" aria-labelledby={`${id}-submitted`}>
        <h3 id={`${id}-submitted`} className="ex-correction-heading">
          {fileSection === 'add' ? 'Archivos agregados' : 'Lo que envió el investigador'}
        </h3>

        {fileSection === 'replace' && !isDischarge && replacedFiles.length > 0 && (
          <SubmissionFilesReview protocolId={protocol.id} scope="staff" files={replacedFiles} showStatus={false} />
        )}

        {fileSection === 'add' && !isDischarge && (addedFiles.length > 0 || legacyFiles.length > 0) && (
          <SubmissionFilesReview
            protocolId={protocol.id}
            scope="staff"
            files={[...addedFiles, ...legacyFiles]}
            showStatus={false}
          />
        )}

        {fileSection === 'all' && !isDischarge && submission.files.length > 0 && (
          showFileGroups ? (
            <Stack gap={3}>
              <Stack gap={2}>
                <h4 className="ex-form-label">Documentos reemplazados</h4>
                <SubmissionFilesReview protocolId={protocol.id} scope="staff" files={replacedFiles} showStatus={false} />
              </Stack>
              <Stack gap={2}>
                <h4 className="ex-form-label">Documentos agregados</h4>
                <SubmissionFilesReview
                  protocolId={protocol.id}
                  scope="staff"
                  files={[...addedFiles, ...legacyFiles]}
                  showStatus={false}
                />
              </Stack>
            </Stack>
          ) : (
            <SubmissionFilesReview protocolId={protocol.id} scope="staff" files={submission.files} showStatus={false} />
          )
        )}

        {fileSection !== 'replace' && !isDischarge && hasDataChanges && (
          <Stack gap={2}>
            <h4 className="ex-form-label">Datos propuestos</h4>
            <SubmissionDataChanges submission={submission} />
          </Stack>
        )}

        {fileSection === 'all' && !isDischarge && submission.files.length === 0 && !hasDataChanges && (
          <p className="ex-correction-muted">Este envío no agrega ni reemplaza archivos ni propone datos.</p>
        )}

        {fileSection === 'all' && isDischarge && (
          <Alert tone="info">
            Al aceptar el descargo, la observación queda corregida sin aplicar archivos ni datos. Si rechazas, indica el motivo para que el investigador vuelva a responder.
          </Alert>
        )}

        {fileSection !== 'replace' && submission.detail.trim() !== '' && (
          <Stack gap={1}>
            <h4 className="ex-form-label">Comentario del investigador</h4>
            <p className="ex-correction-observation__text">{submission.detail}</p>
          </Stack>
        )}
      </Stack>
    </Stack>
  )
}
