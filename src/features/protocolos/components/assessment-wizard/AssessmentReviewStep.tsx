import { useId } from 'react'
import { Alert, Checkbox, Grid, Stack } from '@hrl/core-ui'
import type { CorrectionSubmission, SubmissionObservation } from '@/types/entities'
import { SingleFileSlot } from '../SingleFileSlot'
import { SubmissionDataChanges } from '../SubmissionDataChanges'
import { SubmissionFilesReview } from '../SubmissionFilesReview'
import { acceptanceNotice } from '../document-version-history'
import { REJECTION_VOCABULARY } from '../protocol-review-labels'
import type { splitAssessmentScope } from '../submission-assessment-scope'

export interface AssessmentReviewStepProps {
  protocolId: string
  submission: CorrectionSubmission
  observations: readonly SubmissionObservation[]
  split: ReturnType<typeof splitAssessmentScope>
  selectedOptional: ReadonlySet<string>
  onToggleOptional: (id: string, checked: boolean) => void
  decision: 'ACCEPTED' | 'REJECTED' | ''
  onDecisionChange: (decision: 'ACCEPTED' | 'REJECTED') => void
  detail: string
  onDetailChange: (value: string) => void
  reportFile: File | null
  onReportFileChange: (file: File | null) => void
  editStructure: boolean
  onEditStructureChange: (enabled: boolean) => void
  busy: boolean
}

export function AssessmentReviewStep({
  protocolId,
  submission,
  observations,
  split,
  selectedOptional,
  onToggleOptional,
  decision,
  onDecisionChange,
  detail,
  onDetailChange,
  reportFile,
  onReportFileChange,
  editStructure,
  onEditStructureChange,
  busy,
}: AssessmentReviewStepProps) {
  const id = useId()
  const switchId = useId()
  const requiredIds = new Set(split.required)
  const isDischarge = submission.kind === 'DISCHARGE'
  const notice = acceptanceNotice(submission.files)

  return (
    <Grid gap={5} columns={1} className="ex-correction-selection">
      <Grid as="section" gap={3} columns={1} className="ex-protocolo-expediente--min-w-0" aria-label="Observaciones que se evaluarán">
        <h3 className="ex-correction-heading">Observaciones incluidas en el envío</h3>
        {split.required.length > 0 && (
          <p className="ex-correction-message">
            Esta evaluación se aplicará a todas las observaciones con pedido de este envío ({split.required.length}).
          </p>
        )}
        <Stack gap={2}>
          {observations.map((observation) => (
            <Stack
              as="div"
              gap={3}
              key={observation.id}
              className="ex-correction-observation"
            >
              <Checkbox
                label={
                  <span>
                    {observation.committee} · {observation.text}
                    {requiredIds.has(observation.id) ? ' (requerida)' : ' (informativa, opcional)'}
                  </span>
                }
                checked={requiredIds.has(observation.id) || selectedOptional.has(observation.id)}
                disabled={busy || requiredIds.has(observation.id)}
                onChange={(checked) => onToggleOptional(observation.id, checked)}
              />
            </Stack>
          ))}
        </Stack>
      </Grid>

      <Alert tone="info">
        {isDischarge
          ? 'Al aceptar el descargo, la observación queda corregida sin aplicar archivos ni datos. Si rechazas, indica el motivo para que el investigador vuelva a responder.'
          : 'Al aceptar se promueven los archivos enviados. Opcionalmente puedes modificar los campos del protocolo en los siguientes pasos antes de confirmar.'}
      </Alert>

      {submission.detail && (
        <Grid as="section" gap={2} columns={1} aria-label={isDischarge ? 'Detalle del descargo' : 'Detalle del envío'}>
          <h3 className="ex-correction-heading">{isDischarge ? 'Detalle del descargo' : 'Detalle del investigador'}</h3>
          <p className="ex-correction-observation__text">{submission.detail}</p>
        </Grid>
      )}

      {!isDischarge && (
        <Grid as="section" gap={3} columns={1} className="ex-protocolo-expediente--min-w-0" aria-label="Archivos del intento">
          <h3 className="ex-correction-heading">Archivos del intento</h3>
          {submission.files.length > 0 ? (
            <SubmissionFilesReview protocolId={protocolId} scope="staff" files={submission.files} />
          ) : (
            <p className="ex-correction-muted">Este envío no incluye archivos adjuntos.</p>
          )}
          {notice && <Alert tone="info">{notice}</Alert>}
        </Grid>
      )}

      {!isDischarge && submission.dataChanges?.length > 0 && (
        <Grid as="section" gap={3} columns={1} className="ex-protocolo-expediente--min-w-0" aria-label="Datos propuestos">
          <h3 className="ex-correction-heading">Datos propuestos</h3>
          <SubmissionDataChanges submission={submission} />
        </Grid>
      )}

      <fieldset className="ex-correction-fieldset" disabled={busy}>
        <legend className="ex-correction-legend">Resultado de la evaluación *</legend>
        <Grid gap={2} columns={1}>
          <Stack as="label" gap={3} direction="row" className="ex-correction-radio-option">
            {/* hrl-nativo: el kit no tiene radios; name conserva la navegacion por flechas. */}
            <input
              type="radio"
              name={`${id}-decision`}
              className="ex-correction-radio"
              checked={decision === 'ACCEPTED'}
              onChange={() => onDecisionChange('ACCEPTED')}
            />
            <span>{REJECTION_VOCABULARY.acceptDecision}</span>
          </Stack>
          <Stack as="label" gap={3} direction="row" className="ex-correction-radio-option">
            {/* hrl-nativo: el kit no tiene radios; name conserva la navegacion por flechas. */}
            <input
              type="radio"
              name={`${id}-decision`}
              className="ex-correction-radio"
              checked={decision === 'REJECTED'}
              onChange={() => onDecisionChange('REJECTED')}
            />
            <span>{REJECTION_VOCABULARY.rejectDecision}</span>
          </Stack>
        </Grid>
      </fieldset>

      {decision === 'ACCEPTED' && (
        <Stack gap={2} className="ex-correction-observation">
          <Stack direction="row" align="center" justify="between" gap={3}>
            <Stack gap={1}>
              <span id={`${switchId}-label`} className="ex-correction-heading">
                Realizar cambios en la estructura del protocolo
              </span>
              <span className="ex-correction-muted">
                Opcional: actualiza expediente, líneas, equipo, institución, pago o documentos antes de finalizar. Los campos cambiados se guardarán y se mostrarán al investigador.
              </span>
            </Stack>
            {/* hrl-nativo: Switch de @hrl/core-ui no expone aria-labelledby/ref consistentemente en wizards. */}
            <button
              type="button"
              role="switch"
              id={switchId}
              className="ex-wizard-institutional__switch"
              aria-checked={editStructure}
              aria-labelledby={`${switchId}-label`}
              disabled={busy}
              onClick={() => onEditStructureChange(!editStructure)}
            >
              <span className="ex-wizard-institutional__thumb" />
            </button>
          </Stack>
        </Stack>
      )}

      <Grid as="div" gap={2} columns={1}>
        <label htmlFor={`${id}-detail`} className="ex-form-label">
          Comentario de revisión<span aria-hidden="true" className="ex-wizard-required"> *</span>
        </label>
        {/* hrl-nativo: el kit no tiene textarea; conserva id, maxLength y required. */}
        <textarea
          data-slot="textarea"
          className="ex-protocolo-expediente__input"
          id={`${id}-detail`}
          value={detail}
          onChange={(event) => onDetailChange(event.target.value)}
          placeholder={
            decision === 'REJECTED'
              ? 'Explica qué falta corregir para que el investigador pueda subsanar nuevamente.'
              : 'Describe el resultado de la revisión (se notificará al investigador).'
          }
          maxLength={2000}
          rows={4}
          required
          disabled={busy}
        />
      </Grid>

      <SingleFileSlot
        slot="attachment"
        label="Informe de revisión (opcional)"
        description="JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB."
        value={reportFile ? { kind: 'local', file: reportFile } : null}
        uploading={busy}
        onFiles={([next]) => onReportFileChange(next ?? null)}
        onRemove={() => onReportFileChange(null)}
      />
    </Grid>
  )
}
