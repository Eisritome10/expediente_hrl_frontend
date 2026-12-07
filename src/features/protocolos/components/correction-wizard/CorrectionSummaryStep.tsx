import { useId } from 'react'
import { Alert, Icon, Stack, cx, type IconName } from '@hrl/core-ui'
import type { CorrectionDraftFile } from '@/types/entities'
import { COMMITTEE_COLOR_CLASSES } from '../committee-colors'
import { draftFileTitle, type DataChangeRow, type UncoveredTask } from '../correction-wizard-payload'
import { groupWizardObservations, wizardChangeSections, type ChangeSection, type WizardObservation } from '../correction-wizard-tasks'
import type { CorrectionKind } from '../correction-wizard-steps'
import { formatFileSize } from '../protocol-file-rules'

const TASK_ICONS: Record<ChangeSection['kind'], IconName> = {
  FIELDS: 'sh-pencil',
  REPLACE: 'sh-refresh',
  ADD: 'sh-plus',
  GENERAL: 'sh-inbox',
}

export function CorrectionSummaryStep({
  kind = 'CORRECTION',
  observations,
  detail,
  onDetailChange,
  detailMaxLength = 2000,
  dataRows,
  files,
  currentFiles,
  uncovered,
  staleFileIds = [],
  scope,
  canAccept,
  resolution,
  onResolutionChange,
  disabled = false,
}: {
  kind?: CorrectionKind
  observations: readonly WizardObservation[]
  detail: string
  onDetailChange: (value: string) => void
  detailMaxLength?: number
  dataRows: readonly DataChangeRow[]
  files: readonly CorrectionDraftFile[]
  currentFiles: readonly { id: string; documentName: string | null; version: number }[]
  uncovered: readonly UncoveredTask[]
  staleFileIds?: readonly string[]
  scope: 'staff' | 'researcher'
  canAccept: boolean
  resolution: 'IN_REVIEW' | 'ACCEPTED' | null
  onResolutionChange: (value: 'IN_REVIEW' | 'ACCEPTED') => void
  disabled?: boolean
}) {
  const baseId = useId()
  const detailId = `${baseId}-detail`
  const counterId = `${baseId}-counter`
  const inReviewId = `${baseId}-resolution-in-review`
  const acceptedId = `${baseId}-resolution-accepted`
  const tooLong = detail.trim().length > detailMaxLength
  const staleIds = new Set(staleFileIds)
  const orderedFiles = [...files].sort((a, b) => a.order - b.order)

  return <Stack as="section" gap={5} aria-label="Resumen de la subsanación" className="ex-correction-summary">
    <Stack as="div" gap={2} className="ex-correction-section">
      <h2 className="ex-correction-heading">1 observación</h2>
      <Stack as="ul" gap={2} className="ex-correction-observations">
        {groupWizardObservations(observations).map((observation) => <Stack as="li" gap={2} key={observation.id} className="ex-correction-observation">
          <Stack as="span" gap={2} direction="row" wrap align="center" className="ex-correction-observation__tags">
            <span className={cx(COMMITTEE_COLOR_CLASSES[observation.committee as keyof typeof COMMITTEE_COLOR_CLASSES] ?? '', 'ex-correction-observation__committee')}>
              {observation.committee}
            </span>
            <span className="ex-correction-observation__type">{observation.typeName ?? 'General'}</span>
          </Stack>
          <p className="ex-correction-observation__text">{observation.text}</p>
          {kind !== 'DISCHARGE' && <Stack as="div" gap={2} className="ex-correction-section">
            <p className="ex-correction-task__heading">Qué vas a corregir</p>
            {wizardChangeSections(observation).map((section) => {
              const icon = TASK_ICONS[section.kind]
              return <Stack as="div" gap={1} key={section.kind} className="ex-correction-task">
                <p className="ex-correction-task__heading">{section.title}</p>
                <Stack as="ul" gap={1} className="ex-correction-task__items">
                  {section.items.map((item, itemIndex) => <Stack as="li" gap={2} direction="row" align="start" key={`${section.kind}-${itemIndex}`} className="ex-correction-task__item">
                    <Icon name={icon} size={16} aria-hidden="true" className="ex-correction-task__icon" />
                    <span className="ex-correction-task__text">{item}</span>
                  </Stack>)}
                </Stack>
              </Stack>
            })}
          </Stack>}
        </Stack>)}
      </Stack>
    </Stack>

    <Stack as="div" gap={2} className="ex-correction-section">
      <label htmlFor={detailId} className="ex-correction-heading">{kind === 'DISCHARGE' ? 'Detalle del descargo' : 'Detalle de la corrección'}</label>
      {/* hrl-nativo: el kit no tiene textarea; conserva id, maxLength y aria-describedby. */}
      <textarea data-slot="textarea" className="ex-textarea ex-correction-detail"
        id={detailId}
        value={detail}
        onChange={(event) => onDetailChange(event.target.value)}
        maxLength={detailMaxLength}
        rows={5}
        required
        disabled={disabled}
        aria-describedby={counterId}
      />
      <p id={counterId} className="ex-correction-muted">{detail.length}/{detailMaxLength}</p>
      {detail.trim() === ''
        ? <p className="ex-correction-muted">{kind === 'DISCHARGE' ? 'Describe la respuesta del investigador.' : 'Describe qué corregiste.'}</p>
        : tooLong
          ? <p role="alert" className="ex-correction-error">El detalle admite como máximo {detailMaxLength} caracteres.</p>
          : null}
    </Stack>

    {dataRows.length > 0 && <Stack as="section" gap={2} aria-label="Datos modificados" className="ex-correction-section">
      <h2 className="ex-correction-heading">Datos modificados</h2>
      <Stack as="ul" gap={2} className="ex-correction-observations">
        {dataRows.map((row) => <Stack as="li" gap={1} key={row.field} className="ex-correction-task">
          <p className="ex-correction-change__label">{row.label}</p>
          <p className="ex-correction-change__before">
            Antes: <span className="ex-correction-change__previous">{row.before}</span>
          </p>
          <p className="ex-correction-message">Después: {row.after}</p>
        </Stack>)}
      </Stack>
    </Stack>}

    {kind !== 'DISCHARGE' && (['REPLACE', 'ADD'] as const).map((action) => <Stack as="section" gap={2} key={action} aria-label={action === 'REPLACE' ? 'Documentos reemplazados' : 'Documentos agregados'} className="ex-correction-section">
      <h2 className="ex-correction-heading">{action === 'REPLACE' ? 'Documentos reemplazados' : 'Documentos agregados'}</h2>
      {orderedFiles.filter((file) => file.action === action).length === 0
        ? <p className="ex-correction-muted">Sin cambios.</p>
        : <Stack as="ul" gap={2} className="ex-correction-file-list">
          {orderedFiles.filter((file) => file.action === action).map((file) => <Stack as="li" gap={1} key={file.id} className="ex-correction-file">
            <span className="ex-correction-change__label">{draftFileTitle(file, currentFiles)}{action === 'REPLACE' ? ` → ${file.originalName}` : ''}</span>
            {action === 'ADD' && <span className="ex-correction-message">{file.originalName}</span>}
            {staleIds.has(file.id) && <span className="ex-correction-error">Documento no vigente</span>}
            <span className="ex-correction-metadata">{formatFileSize(file.sizeBytes)}</span>
          </Stack>)}
        </Stack>}
    </Stack>)}

    {/* hrl-nativo: Alert fija status y envuelve children en p; se conserva alert y la lista. */}
    {uncovered.length > 0 && <Stack gap={1} role="alert" data-slot="alert" className="ex-correction-notice">
      <Stack gap={1} data-slot="alert-description">
        <p className="ex-correction-message">Hay documentos pendientes de cubrir:</p>
        <Stack as="ul" gap={1} className="ex-correction-task__items">
          {uncovered.map((task, index) => <li key={`${task.observationId}-${task.kind}-${index}`}>{task.label}</li>)}
        </Stack>
      </Stack>
    </Stack>}

    {scope === 'staff' && <fieldset className="ex-correction-fieldset" disabled={disabled}>
      <legend className="ex-correction-legend">Resultado del registro</legend>
      <Stack gap={3} role="radiogroup" data-slot="radio-group" aria-disabled={disabled}>
        <Stack as="div" gap={3} direction="row" align="center" className="ex-correction-resolution__option">
          {/* hrl-nativo: radio con ID y name común para conservar selección por teclado. */}
          <input type="radio" data-slot="radio-group-item" className="ex-correction-radio" name={`${baseId}-resolution`} id={inReviewId} value="IN_REVIEW" checked={(resolution ?? 'IN_REVIEW') === 'IN_REVIEW'} disabled={disabled}
            onChange={(event) => {
              const value = event.target.value
              if (value === 'IN_REVIEW' || value === 'ACCEPTED') onResolutionChange(value)
            }} />
          <label htmlFor={inReviewId} className="ex-correction-resolution__label">{kind === 'DISCHARGE' ? 'Pendiente de verificación' : 'Dejar en revisión'}</label>
        </Stack>
        {canAccept && <Stack as="div" gap={3} direction="row" align="center" className="ex-correction-resolution__option">
          {/* hrl-nativo: radio del mismo grupo con ID y disabled. */}
          <input type="radio" data-slot="radio-group-item" className="ex-correction-radio" name={`${baseId}-resolution`} id={acceptedId} value="ACCEPTED" checked={resolution === 'ACCEPTED'} disabled={disabled}
            onChange={(event) => {
              const value = event.target.value
              if (value === 'IN_REVIEW' || value === 'ACCEPTED') onResolutionChange(value)
            }} />
          <label htmlFor={acceptedId} className="ex-correction-resolution__label">{kind === 'DISCHARGE' ? 'Aceptada' : 'Marcar como corregida'}</label>
        </Stack>}
      </Stack>
      {resolution === 'ACCEPTED' && canAccept && <>
        {dataRows.length > 0 && <p role="status" className="ex-correction-resolution__notice">Los datos propuestos se aplicarán al protocolo al registrar.</p>}
        <p role="status" className="ex-correction-resolution__notice">Se notificará por correo al investigador principal.</p>
      </>}
      {resolution === 'ACCEPTED' && !canAccept && <div data-slot="alert"><Alert tone="error">
        <span data-slot="alert-description">Ya no puedes marcar como corregida. Elige dejar en revisión para continuar.</span>
      </Alert></div>}
    </fieldset>}
  </Stack>
}
