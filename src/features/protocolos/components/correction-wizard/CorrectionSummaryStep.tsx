import { useId } from 'react'
import { Alert, Icon, Stack, cx, type IconName } from '@hrl/core-ui'
import type { CorrectionDraftFile } from '@/types/entities'
import { RadioCardGroup, type RadioCardOption } from '@/components/shared/RadioCardGroup'
import { FileVisual } from '@/components/shared/FileVisual'
import { COMMITTEE_COLOR_CLASSES } from '../committee-colors'
import type { DataChangeRow, UncoveredTask } from '../correction-wizard-payload'
import { groupWizardObservations, wizardChangeSections, type ChangeSection, type WizardObservation } from '../correction-wizard-tasks'
import { documentDisplayNames } from '../document-labels'
import { formatFileSize, normalizeDocumentName } from '../protocol-file-rules'

const TASK_ICONS: Record<ChangeSection['kind'], IconName> = {
  FIELDS: 'sh-pencil',
  REPLACE: 'sh-refresh',
  ADD: 'sh-plus',
  GENERAL: 'sh-inbox',
}

export function CorrectionSummaryStep({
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
  observations: readonly WizardObservation[]
  detail: string
  onDetailChange: (value: string) => void
  detailMaxLength?: number
  dataRows: readonly DataChangeRow[]
  files: readonly CorrectionDraftFile[]
  currentFiles: readonly {
    id: string
    documentName: string | null
    version: number
    documentId?: string | null
    createdAt?: string
  }[]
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
  const detailHintId = `${baseId}-detail-hint`
  const counterId = `${baseId}-counter`
  const tooLong = detail.trim().length > detailMaxLength
  const resolutionOptions: RadioCardOption<'IN_REVIEW' | 'ACCEPTED'>[] = canAccept
    ? [
        { value: 'IN_REVIEW', label: 'Dejar en revisión' },
        { value: 'ACCEPTED', label: 'Marcar como corregida' },
      ]
    : [{ value: 'IN_REVIEW', label: 'Dejar en revisión' }]
  const staleIds = new Set(staleFileIds)
  const displayNames = documentDisplayNames(currentFiles.map((file) => ({
    id: file.id,
    documentId: file.documentId ?? null,
    documentName: file.documentName,
    createdAt: file.createdAt ?? '',
  })))
  const orderedFiles = [...files].sort((a, b) => a.order - b.order)
  const groups = groupWizardObservations(observations)
  const detailHint = 'Opcional. Describe qué corregiste y por qué. Máximo 2000 caracteres.'
  const groupFiles = (group: (typeof groups)[number]) => orderedFiles.filter((file) => (file.action === 'REPLACE'
    ? file.targetFileId !== null && group.replaceDocuments.some((document) => document.fileId === file.targetFileId)
    : group.addDocuments.some((name) => normalizeDocumentName(name) === normalizeDocumentName(file.documentName ?? ''))))
  const fileRow = (file: CorrectionDraftFile) => {
    if (file.action === 'ADD') {
      return { label: 'Agrega', title: file.documentName ?? 'Documento nuevo' }
    }
    const target = file.targetFileId === null
      ? undefined
      : currentFiles.find((current) => current.id === file.targetFileId)
    return {
      label: 'Reemplaza',
      title: target
        ? `${target.documentName ? displayNames.get(target.id) ?? target.documentName : 'Documento'} (v${target.version})`
        : 'Documento no disponible',
    }
  }

  return <Stack as="section" gap={5} aria-label="Resumen de la subsanación" className="ex-correction-summary">
    <Stack as="div" gap={2} className="ex-correction-section">
      <h2 className="ex-correction-heading">1 observación</h2>
      <Stack as="ul" gap={2} className="ex-correction-observations">
        {groups.map((observation) => {
          const observationFiles = groupFiles(observation)
          return <Stack as="li" gap={2} key={observation.id} className="ex-correction-observation">
            <Stack as="span" gap={2} direction="row" wrap align="center" className="ex-correction-observation__tags">
              <span className={cx(COMMITTEE_COLOR_CLASSES[observation.committee as keyof typeof COMMITTEE_COLOR_CLASSES] ?? '', 'ex-correction-observation__committee')}>
                {observation.committee}
              </span>
              <span className="ex-correction-observation__type">{observation.typeName ?? 'General'}</span>
            </Stack>
            <p className="ex-correction-observation__text">{observation.text}</p>
            <Stack as="div" gap={2} className="ex-correction-section">
              <p className="ex-correction-task__heading">Qué vas a corregir</p>
              {observationFiles.length > 0
                ? <Stack as="ul" gap={2} className="ex-correction-file-list">
                    {observationFiles.map((file) => {
                      const row = fileRow(file)
                      return <li key={file.id}>
                        <div className="ex-protocolo-files__file">
                          <div className="ex-protocolo-files__file-head">
                            <FileVisual name={file.originalName} />
                            <Stack gap={1} className="ex-protocolo-files__body">
                              <p className="ex-protocolo-files__name">{row.title}</p>
                              <p className="ex-protocolo-files__meta">{`${row.label} · ${file.originalName} · ${formatFileSize(file.sizeBytes)}`}</p>
                              {file.unchanged === true && <p className="ex-correction-message">Este archivo es idéntico a la versión actual.</p>}
                              {staleIds.has(file.id) && <p className="ex-correction-muted">Documento no vigente</p>}
                            </Stack>
                          </div>
                        </div>
                      </li>
                    })}
                  </Stack>
                : wizardChangeSections(observation).map((section) => {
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
            </Stack>
          </Stack>
        })}
      </Stack>
    </Stack>

    <Stack as="div" gap={2} className="ex-correction-section">
      <label htmlFor={detailId} className="ex-correction-heading">Detalle de la corrección (opcional)</label>
      <p id={detailHintId} className="ex-correction-detail__hint">{detailHint}</p>
      {/* hrl-nativo: el kit no tiene textarea; conserva id, maxLength y aria-describedby. */}
      <textarea data-slot="textarea" className="ex-textarea ex-correction-detail"
        id={detailId}
        value={detail}
        onChange={(event) => onDetailChange(event.target.value)}
        maxLength={detailMaxLength}
        rows={5}
        disabled={disabled}
        aria-describedby={`${detailHintId} ${counterId}`}
      />
      <p id={counterId} className="ex-correction-muted ex-correction-detail__counter">{detail.length}/{detailMaxLength}</p>
      {tooLong && <p role="alert" className="ex-correction-error">El detalle admite como máximo {detailMaxLength} caracteres.</p>}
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

    {/* hrl-nativo: Alert fija status y envuelve children en p; se conserva alert y la lista. */}
    {uncovered.length > 0 && <Stack gap={1} role="alert" data-slot="alert" className="ex-correction-notice">
      <Stack gap={1} data-slot="alert-description">
        <p className="ex-correction-message">Hay documentos pendientes de cubrir:</p>
        <Stack as="ul" gap={1} className="ex-correction-task__items">
          {uncovered.map((task, index) => <li key={`${task.observationId}-${task.kind}-${index}`}>{task.label}</li>)}
        </Stack>
      </Stack>
    </Stack>}

    {scope === 'staff' && <Stack as="div" gap={3}>
      <RadioCardGroup
        legend="Resultado del registro"
        value={resolution ?? 'IN_REVIEW'}
        onChange={onResolutionChange}
        options={resolutionOptions}
        disabled={disabled}
      />
      {resolution === 'ACCEPTED' && canAccept && <>
        {dataRows.length > 0 && <p role="status" className="ex-correction-resolution__notice">Los datos propuestos se aplicarán al protocolo al registrar.</p>}
        <p role="status" className="ex-correction-resolution__notice">Se notificará por correo al investigador principal.</p>
      </>}
      {resolution === 'ACCEPTED' && !canAccept && <div data-slot="alert"><Alert tone="error">
        <span data-slot="alert-description">Ya no puedes marcar como corregida. Elige dejar en revisión para continuar.</span>
      </Alert></div>}
    </Stack>}
  </Stack>
}
