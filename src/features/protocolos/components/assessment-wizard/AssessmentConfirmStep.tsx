import { useEffect, useId, useRef, useState } from 'react'
import { Alert, Button, Stack } from '@hrl/core-ui'
import { SingleFileSlot } from '../SingleFileSlot'

export interface AssessmentConfirmStepProps {
  decision: 'ACCEPTED' | 'REJECTED'
  /** Cantidad de observaciones incluidas en la evaluación. */
  observationCount: number
  isDischarge: boolean
  /** El envío trae archivos que pasarían a ser vigentes al aceptar. */
  hasFiles: boolean
  detail: string
  onDetailChange: (value: string) => void
  reportFile: File | null
  onReportFileChange: (file: File | null) => void
  /** Error de validación del informe adjunto; mantiene desplegada su zona de carga. */
  reportError?: string | null
  editStructure: boolean
  onEditStructureChange: (enabled: boolean) => void
  /** El paso está visible: al rechazar se enfoca el comentario obligatorio. */
  active: boolean
  /** El usuario intentó confirmar: revela el error del comentario sin esperar al blur. */
  commentAttempted?: boolean
  busy: boolean
}

const REJECT_COMMENT_REQUIRED = 'Escribe un comentario para rechazar el envío.'

/**
 * Paso «Confirmar»: muestra la decisión elegida con su consecuencia en un aviso y
 * reúne los campos editables (comentario, estructura e informe). El resumen final
 * de estructura, cuando se activa, lo aporta `AssessmentSummaryStep`.
 */
export function AssessmentConfirmStep({
  decision,
  observationCount,
  isDischarge,
  hasFiles,
  detail,
  onDetailChange,
  reportFile,
  onReportFileChange,
  reportError = null,
  editStructure,
  onEditStructureChange,
  active,
  commentAttempted = false,
  busy,
}: AssessmentConfirmStepProps) {
  const id = useId()
  const switchId = useId()
  const commentErrorId = `${id}-detail-error`
  const reportPanelId = `${id}-report`
  const commentRef = useRef<HTMLTextAreaElement>(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [commentTouched, setCommentTouched] = useState(false)
  /** Con archivo o error la zona del informe no se puede plegar. */
  const reportExpanded = reportOpen || reportFile !== null || Boolean(reportError)
  const rejecting = decision === 'REJECTED'
  const commentError = rejecting && (commentTouched || commentAttempted) && !detail.trim()
    ? REJECT_COMMENT_REQUIRED
    : null

  // Al rechazar el comentario es obligatorio: se enfoca al llegar al paso y al
  // intentar confirmar sin comentario.
  useEffect(() => {
    if (active && rejecting && (commentAttempted || !detail.trim())) commentRef.current?.focus()
  }, [active, rejecting, detail, commentAttempted])

  const consequence = [
    decision === 'ACCEPTED'
      ? (observationCount > 1 ? 'Las observaciones quedan corregidas' : 'La observación queda corregida')
        + (hasFiles && !isDischarge ? ' y los archivos pasan a ser los vigentes.' : '.')
      : 'No se aplica nada y el investigador tendrá que corregir de nuevo.',
    'Se notificará al investigador.',
    'Puedes cambiarla volviendo a «Revisar».',
  ].join(' ')

  return (
    <Stack gap={4}>
      <Alert tone="info" title={`Decisión: ${decision === 'ACCEPTED' ? 'Aceptar' : 'Rechazar'}`}>
        {consequence}
      </Alert>

      <Stack as="section" gap={4} className="ex-surface" aria-label="Datos de la evaluación">
        <Stack gap={2}>
          <label htmlFor={`${id}-detail`} className="ex-form-label">
            {rejecting ? (
              <>Comentario de revisión<span data-slot="form-required" aria-hidden="true" className="ex-form-required"> *</span></>
            ) : (
              'Comentario de revisión (opcional)'
            )}
          </label>
          {/* hrl-nativo: el kit no tiene textarea; conserva id, maxLength y required. */}
          <textarea
            data-slot="textarea"
            className="ex-textarea"
            id={`${id}-detail`}
            ref={commentRef}
            value={detail}
            onChange={(event) => onDetailChange(event.target.value)}
            onBlur={() => setCommentTouched(true)}
            placeholder={
              rejecting
                ? 'Explica qué falta corregir para que el investigador pueda subsanar nuevamente.'
                : 'Opcional. Añade una nota para el investigador.'
            }
            maxLength={2000}
            rows={4}
            required={rejecting}
            aria-invalid={commentError ? true : undefined}
            aria-describedby={commentError ? commentErrorId : undefined}
            disabled={busy}
          />
          {commentError && <p role="alert" id={commentErrorId} className="ex-review-error">{commentError}</p>}
        </Stack>

        {decision === 'ACCEPTED' && (
          <Stack direction="row" align="center" justify="between" gap={3}>
            <Stack gap={1}>
              <span id={`${switchId}-label`} className="ex-form-label">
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
        )}

        <Stack gap={2}>
          <Button
            type="button"
            tone="ghost"
            icon="sh-upload"
            className="ex-correction-action"
            aria-expanded={reportExpanded}
            aria-controls={reportPanelId}
            disabled={busy}
            onClick={() => setReportOpen((open) => !open)}
          >
            Adjuntar informe (opcional)
          </Button>
          <div id={reportPanelId} hidden={!reportExpanded}>
            <SingleFileSlot
              slot="attachment"
              label="Informe de revisión (opcional)"
              description="JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB."
              value={reportFile ? { kind: 'local', file: reportFile } : null}
              uploading={busy}
              pageDragging={active && reportExpanded ? undefined : false}
              onFiles={([next]) => onReportFileChange(next ?? null)}
              onRemove={() => onReportFileChange(null)}
            />
            {reportError && <p role="alert" className="ex-review-error">{reportError}</p>}
          </div>
        </Stack>
      </Stack>
    </Stack>
  )
}
