import { useId } from 'react'
import { Alert, Badge, Button, Checkbox, Grid, Icon, Stack } from '@hrl/core-ui'
import type { CorrectionSubmission, SubmissionObservation } from '@/types/entities'
import { FileVisual } from '@/components/shared/FileVisual'
import { RadioCardGroup } from '@/components/shared/RadioCardGroup'
import { formatInstant } from '@/lib/date-format'
import { FilePreviewButton } from '../FilePreviewButton'
import { SingleFileSlot } from '../SingleFileSlot'
import { useProtocolFileDownload } from '../../hooks/useProtocolFileDownload'
import { SubmissionDataChanges } from '../SubmissionDataChanges'
import { submissionItemView } from '../document-version-history'
import { formatFileSize } from '../protocol-file-rules'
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
  /** Error de campo del resultado de la evaluación; se muestra bajo el grupo. */
  resultError?: string | null
  /** Error de campo del comentario de revisión; se muestra bajo el textarea. */
  commentError?: string | null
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
  resultError = null,
  commentError = null,
  busy,
}: AssessmentReviewStepProps) {
  const id = useId()
  const switchId = useId()
  const resultErrorId = `${id}-result-error`
  const commentErrorId = `${id}-detail-error`
  const requiredIds = new Set(split.required)
  const { download, downloading } = useProtocolFileDownload(protocolId, 'staff')
  const isDischarge = submission.kind === 'DISCHARGE'
  const includedCount = observations.filter(
    (observation) => requiredIds.has(observation.id) || selectedOptional.has(observation.id),
  ).length
  const hasInformative = observations.some((observation) => !requiredIds.has(observation.id))
  const requiredObservations = observations.filter((observation) => requiredIds.has(observation.id))
  const informativeObservations = observations.filter((observation) => !requiredIds.has(observation.id))
  const changesTitle = decision === 'REJECTED'
    ? 'Cambios propuestos por el investigador'
    : 'Qué cambia en el protocolo'
  const acceptDescription = isDischarge
    ? 'La observación queda corregida. No se aplica ningún archivo ni dato.'
    : 'Se aplican los cambios de arriba y la observación queda corregida.'
  const hasDataChanges = (submission.dataChanges?.length ?? 0) > 0

  return (
    <Stack gap={5}>
      <Grid as="section" gap={3} columns={1} className="ex-correction-selection" aria-label={changesTitle}>
        <h2 className="ex-protocolo-sr-only">{changesTitle}</h2>
        {decision === 'REJECTED' && (
          <p className="ex-correction-muted">Si rechazas, ningún cambio se aplica.</p>
        )}

        <h3 className="ex-correction-heading">Observaciones que se atienden ({includedCount})</h3>
        {requiredObservations.length > 0 && (
          <ul className="ex-correction-list">
            {requiredObservations.map((observation) => (
              <li className="ex-correction-observation" key={observation.id}>
                <Stack gap={1}>
                  <Badge tone="none" label="Requerida" />
                  <p className="ex-correction-observation__text">{observation.text}</p>
                </Stack>
              </li>
            ))}
          </ul>
        )}

        {hasInformative && (
          <>
            <h4 className="ex-correction-heading">Informativas (opcionales)</h4>
            <ul className="ex-correction-list">
              {informativeObservations.map((observation) => (
                <li className="ex-correction-observation" key={observation.id}>
                  <Checkbox
                    label={<span>{observation.text}</span>}
                    checked={selectedOptional.has(observation.id)}
                    disabled={busy}
                    onChange={(checked) => onToggleOptional(observation.id, checked)}
                  />
                </li>
              ))}
            </ul>
          </>
        )}

        {!isDischarge && submission.files.length > 0 && (
          <>
            <h4 className="ex-correction-heading">Archivos que se agregan o reemplazan</h4>
            <ul className="ex-correction-list">
              {submission.files.map((entry) => {
                const view = submissionItemView(entry)
                const hideDocumentLabel = entry.action === 'LEGACY' && view.documentLabel === 'DOCUMENTO'
                const actionBadgeTone = entry.action === 'REPLACE' ? 'info' : entry.action === 'ADD' ? 'ok' : 'none'
                const fromVersion = entry.fromVersion ?? entry.replaces?.version ?? null
                const toVersion = entry.action === 'REPLACE'
                  ? entry.toVersion ?? (fromVersion ? fromVersion + 1 : null)
                  : null
                const versionChangeLabel = fromVersion && toVersion ? `v${fromVersion} → v${toVersion}` : null
                const actionBadgeLabel = versionChangeLabel ? `${view.actionLabel} · ${versionChangeLabel}` : view.actionLabel
                const metaParts = [
                  hideDocumentLabel ? null : entry.file.originalName,
                  formatFileSize(entry.file.sizeBytes),
                  formatInstant(entry.file.createdAt, 'date'),
                ].filter((part): part is string => Boolean(part))

                return (
                  <li className="ex-correction-file" key={entry.id}>
                    <div className="ex-protocolo-files__file">
                      <div className="ex-protocolo-files__file-head">
                        <FileVisual name={entry.file.originalName} />
                        <Stack gap={1} className="ex-protocolo-files__body">
                          <Badge tone={actionBadgeTone} label={actionBadgeLabel} />
                          <p className="ex-protocolo-files__name">
                            {hideDocumentLabel ? entry.file.originalName : view.documentLabel}
                          </p>
                          <p className="ex-protocolo-files__meta">{metaParts.join(' · ')}</p>
                        </Stack>
                      </div>
                      <div className="ex-protocolo-files__file-toolbar">
                        <Stack direction="row" wrap align="center" gap={2} className="ex-protocolo-files__actions">
                          <FilePreviewButton
                            protocolId={protocolId}
                            scope="staff"
                            file={entry.file}
                            variant="outline"
                            ariaLabel={`Ver ${entry.file.originalName}`}
                          />
                          <Button data-slot="button" type="button" tone="ghost" size="sm" className="ex-protocolo-files__action"
                            aria-label={`Descargar ${entry.file.originalName}`} title={`Descargar ${entry.file.originalName}`}
                            disabled={downloading !== null} onClick={() => void download(entry.file)}>
                            <Icon name="sh-export" />Descargar
                          </Button>
                        </Stack>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </>
        )}

        {!isDischarge && hasDataChanges && (
          <>
            <h4 className="ex-correction-heading">Datos propuestos</h4>
            <SubmissionDataChanges submission={submission} />
          </>
        )}

        {!isDischarge && submission.files.length === 0 && !hasDataChanges && (
          <p className="ex-correction-muted">Este envío no agrega ni reemplaza archivos ni propone datos.</p>
        )}

        {isDischarge && (
          <Alert tone="info">
            Al aceptar el descargo, la observación queda corregida sin aplicar archivos ni datos. Si rechazas, indica el motivo para que el investigador vuelva a responder.
          </Alert>
        )}

        {submission.detail && (
          <>
            <h4 className="ex-correction-heading">Comentario del investigador</h4>
            <p className="ex-correction-observation__text">{submission.detail}</p>
          </>
        )}
      </Grid>

      {/* RadioCardGroup no expone aria-invalid ni aria-describedby: el estado inválido va en el contenedor
          del grupo con role="group", que sí los admite, y el texto de error, con role="alert", se anuncia al aparecer. */}
      <Stack gap={2} role="group" aria-invalid={resultError ? true : undefined} aria-describedby={resultError ? resultErrorId : undefined}>
        <RadioCardGroup
          className="ex-correction-required-legend"
          legend="Resultado de la evaluación"
          value={decision === '' ? null : decision}
          onChange={onDecisionChange}
          disabled={busy}
          options={[
            {
              value: 'ACCEPTED',
              label: REJECTION_VOCABULARY.acceptDecision,
              description: acceptDescription,
            },
            {
              value: 'REJECTED',
              label: REJECTION_VOCABULARY.rejectDecision,
              description: 'No se aplica ningún cambio. El investigador deberá presentar una nueva corrección.',
            },
          ]}
        />
        {resultError && <p role="alert" id={resultErrorId} className="ex-review-error">{resultError}</p>}
      </Stack>

      {decision === 'ACCEPTED' && (
        <Stack gap={2} className="ex-correction-observation">
          <Stack direction="row" align="center" justify="between" gap={3}>
            <Stack gap={1}>
              <span id={`${switchId}-label`} className="ex-correction-heading">
                ¿Cambiar la estructura del protocolo?
              </span>
              <span className="ex-correction-muted">
                Opcional. Edita campos del protocolo antes de confirmar. Los cambios se notifican al investigador.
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
          {decision === 'REJECTED' ? (
            <>Comentario de revisión<span aria-hidden="true" className="ex-wizard-required"> *</span></>
          ) : decision === 'ACCEPTED' ? (
            'Comentario de revisión (opcional)'
          ) : (
            'Comentario de revisión'
          )}
        </label>
        {/* hrl-nativo: el kit no tiene textarea; conserva id, maxLength y required. */}
        <textarea
          data-slot="textarea"
          className="ex-textarea"
          id={`${id}-detail`}
          value={detail}
          onChange={(event) => onDetailChange(event.target.value)}
          placeholder={
            decision === 'ACCEPTED'
              ? 'Opcional. Añade una nota para el investigador.'
              : decision === 'REJECTED'
                ? 'Explica qué falta corregir para que el investigador pueda subsanar nuevamente.'
                : 'Describe el resultado de la revisión (se notificará al investigador).'
          }
          maxLength={2000}
          rows={4}
          required={decision === 'REJECTED'}
          aria-invalid={commentError ? true : undefined}
          aria-describedby={commentError ? commentErrorId : undefined}
          disabled={busy}
        />
        {commentError && <p role="alert" id={commentErrorId} className="ex-review-error">{commentError}</p>}
      </Grid>

      <Stack gap={2}>
        <p className="ex-form-label">Informe de revisión (opcional)</p>
        <SingleFileSlot
          slot="attachment"
          label="Informe de revisión (opcional)"
          description="JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB."
          value={reportFile ? { kind: 'local', file: reportFile } : null}
          uploading={busy}
          onFiles={([next]) => onReportFileChange(next ?? null)}
          onRemove={() => onReportFileChange(null)}
        />
      </Stack>
    </Stack>
  )
}
