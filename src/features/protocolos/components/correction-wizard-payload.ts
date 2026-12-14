import type {
  CorrectionDraftFile,
  CorrectionDraftPayload,
  CorrectionDraftStep,
} from '../../../types/entities.ts'
import type { CorrectionStepId } from './correction-wizard-steps.ts'
import type { CorrectionEntry } from './correction-submission-files.ts'
import type {
  CorrectionCurrentFileLike,
  ObservationDocumentRef,
} from './correction-entry-drafts.ts'
import { observationDocumentHints } from './correction-entry-drafts.ts'
import type { WizardObservation } from './correction-wizard-tasks.ts'
import {
  EDITABLE_FIELD_KIND,
  EDITABLE_FIELD_LABELS,
  PROTOCOL_EDITABLE_FIELDS,
  buildProposedData,
  formatDataValue,
  isEditableField,
  normalizeClinicalHistoryDraft,
} from './protocol-editable-fields.ts'
import type {
  EditableValues,
  ProtocolEditableField,
} from './protocol-editable-fields.ts'

/** Detalle que se envía: el texto del usuario sin espacios sobrantes; puede quedar vacío. */
export function correctionDetailForSubmit(detail: string): string {
  return detail.trim()
}

/** Estado del asistente que se persiste en el borrador de subsanación. */
export type WizardDraftState = {
  observationIds: string[]
  detail: string
  resolution: 'IN_REVIEW' | 'ACCEPTED' | null
  values: EditableValues
  step: CorrectionDraftStep
  maxStep: CorrectionDraftStep
}

/** Entrada de `buildDraftPayload`. */
type BuildDraftPayloadInput = {
  observationIds: readonly string[]
  detail: string
  resolution: 'IN_REVIEW' | 'ACCEPTED' | null
  values: EditableValues
  original: EditableValues
  fields: readonly string[]
  step: CorrectionStepId | CorrectionDraftStep
  maxStep: CorrectionStepId | CorrectionDraftStep
}

/** Arma el payload persistible a partir del estado actual del asistente. */
export function buildDraftPayload(input: BuildDraftPayloadInput): CorrectionDraftPayload {
  const proposed = buildProposedData(input.original, input.values, input.fields)
  const proposedData: Record<string, string | boolean> = {}
  if (proposed !== undefined) {
    for (const field of PROTOCOL_EDITABLE_FIELDS) {
      const value = proposed[field]
      if (value !== undefined) proposedData[field] = value
    }
  }

  return {
    observationIds: [...input.observationIds],
    detail: input.detail,
    proposedData,
    resolution: input.resolution,
    step: input.step === 'replace' || input.step === 'add' ? 'documents' : input.step,
    maxStep: input.maxStep === 'replace' || input.maxStep === 'add' ? 'documents' : input.maxStep,
  }
}

/** Contexto para restaurar un borrador sobre las observaciones disponibles. */
type RestoreDraftContext = {
  observations: readonly (Pick<WizardObservation, 'id' | 'editableFields'> & { groupId?: string | null; reviewId?: string })[]
  original: EditableValues
  scope?: 'staff' | 'mine'
}

/**
 * Restaura el estado del asistente desde un payload, descartando observaciones que ya
 * no existen y valores propuestos que no sean válidos para los campos habilitados.
 */
export function restoreDraftState(
  payload: CorrectionDraftPayload,
  ctx: RestoreDraftContext,
): WizardDraftState & { droppedCount: number } {
  const observationIds = applyUrlObservation(payload.observationIds, null, ctx.observations)

  const allowed = ctx.scope === 'staff' ? PROTOCOL_EDITABLE_FIELDS : []
  const allowedSet = new Set<ProtocolEditableField>(allowed)

  let values: EditableValues = ctx.original
  for (const field of PROTOCOL_EDITABLE_FIELDS) {
    if (!isEditableField(field)) continue
    if (!Object.prototype.hasOwnProperty.call(payload.proposedData, field)) continue
    if (!allowedSet.has(field)) continue

    const value = payload.proposedData[field]
    const compatible = EDITABLE_FIELD_KIND[field] === 'boolean'
      ? typeof value === 'boolean'
      : typeof value === 'string'
    if (!compatible) continue

    values = { ...values, [field]: value }
  }

  return {
    observationIds,
    detail: payload.detail,
    resolution: payload.resolution,
    values: normalizeClinicalHistoryDraft(values),
    step: payload.step,
    maxStep: payload.maxStep,
    droppedCount: payload.observationIds.filter((id, index) => !observationIds.includes(id) || payload.observationIds.indexOf(id) !== index).length,
  }
}

/** Indica si dos payloads representan el mismo estado de borrador. */
export function payloadsEqual(a: CorrectionDraftPayload, b: CorrectionDraftPayload): boolean {
  if (a.observationIds.length !== b.observationIds.length) return false
  for (let i = 0; i < a.observationIds.length; i += 1) {
    if (a.observationIds[i] !== b.observationIds[i]) return false
  }

  if (a.detail !== b.detail) return false
  if (a.resolution !== b.resolution) return false
  if (a.step !== b.step) return false
  if (a.maxStep !== b.maxStep) return false

  const aKeys = Object.keys(a.proposedData)
  const bKeys = Object.keys(b.proposedData)
  if (aKeys.length !== bKeys.length) return false
  for (const key of aKeys) {
    if (!Object.prototype.hasOwnProperty.call(b.proposedData, key)) return false
    if (a.proposedData[key] !== b.proposedData[key]) return false
  }
  return true
}

/** Convierte los archivos persistidos del borrador en entradas enviables, por orden. */
export function draftFilesToEntries(
  files: readonly CorrectionDraftFile[],
): CorrectionEntry<{ name: string; size: number }>[] {
  return [...files]
    .sort((a, b) => a.order - b.order)
    .map((file) => ({
      file: { name: file.originalName, size: file.sizeBytes },
      item: file.action === 'REPLACE'
        ? { action: 'REPLACE', targetFileId: file.targetFileId ?? '' }
        : {
            action: 'ADD',
            documentName: file.documentName ?? '',
            ...(file.documentType?.trim() ? { documentType: file.documentType.trim() } : {}),
          },
    }))
}

/** Título legible de un archivo del borrador según su acción y documentos vigentes. */
export function draftFileTitle(
  file: Pick<CorrectionDraftFile, 'action' | 'targetFileId' | 'documentName'>,
  currentFiles: readonly { id: string; documentName: string | null; version: number }[],
): string {
  if (file.action === 'ADD') return `Agrega: ${file.documentName ?? 'Documento nuevo'}`

  const target = file.targetFileId === null
    ? undefined
    : currentFiles.find((current) => current.id === file.targetFileId)
  if (target === undefined) return 'Reemplaza: Documento no disponible'
  return `Reemplaza: ${target.documentName ?? 'Documento'} (v${target.version})`
}

/** Identificadores de archivos REPLACE cuyo destino ya no es un documento vigente. */
export function staleDraftFileIds(
  files: readonly Pick<CorrectionDraftFile, 'id' | 'action' | 'targetFileId'>[],
  currentFiles: readonly { id: string; kind: string; current: boolean }[],
): string[] {
  const stale: string[] = []
  for (const file of files) {
    if (file.action !== 'REPLACE') continue
    const targetId = file.targetFileId
    const target = targetId === null
      ? undefined
      : currentFiles.find((current) => current.id === targetId)
    const validTarget = target !== undefined
      && target.current === true
      && (target.kind === 'PROTOCOL' || target.kind === 'ATTACHMENT')
    if (!validTarget) stale.push(file.id)
  }
  return stale
}

/** Tarea de documentos de una observación que el borrador todavía no cubre. */
export type UncoveredTask = { observationId: string; kind: 'REPLACE' | 'ADD'; label: string }

/**
 * Tareas de documentos que las observaciones piden y los archivos aún no cubren.
 * Usa la misma regla que el backend (`findUncoveredRequests`): un REPLACE cubre por
 * identidad de documento y los ADD se cuentan, sin emparejar por nombre.
 */
export function uncoveredDocumentTasks(
  observations: readonly {
    id: string
    requiresNewDocument?: boolean
    document?: ObservationDocumentRef | null
  }[],
  files: readonly Pick<CorrectionDraftFile, 'action' | 'targetFileId'>[],
  currentFiles: readonly CorrectionCurrentFileLike[],
): UncoveredTask[] {
  const hints = observationDocumentHints(observations, currentFiles)
  const replaceTargets = files.flatMap((file) => {
    if (file.action !== 'REPLACE' || file.targetFileId === null) return []
    const target = currentFiles.find((current) => current.id === file.targetFileId)
    return target === undefined ? [] : [target]
  })

  const uncovered: UncoveredTask[] = []
  for (const observation of observations) {
    const document = observation.document
    if (!document || document.removed) continue
    const documentId = document.documentId
      ?? currentFiles.find((file) => file.id === document.fileId)?.documentId
      ?? null
    const covered = replaceTargets.some((target) => documentId !== null
      ? target.documentId === documentId
      : target.id === document.fileId)
    if (covered) continue
    const label = hints.find((hint) => hint.observationId === observation.id && hint.kind === 'REPLACE')?.label
      ?? 'Reemplazar el documento solicitado'
    uncovered.push({ observationId: observation.id, kind: 'REPLACE', label })
  }

  const requested = observations.filter((observation) => observation.requiresNewDocument === true || observation.document?.removed === true)
  const added = files.filter((file) => file.action === 'ADD').length
  const missing = Math.max(0, requested.length - added)
  for (const observation of requested.slice(0, missing)) {
    const label = hints.find((hint) => hint.observationId === observation.id && hint.kind === 'ADD')?.label
      ?? 'Agregar un documento nuevo'
    uncovered.push({ observationId: observation.id, kind: 'ADD', label })
  }
  return uncovered
}

/** Fila de comparación entre el valor anterior y el propuesto de un campo editable. */
export type DataChangeRow = {
  field: ProtocolEditableField
  label: string
  before: string
  after: string
}

/** Filas de datos modificados, en orden canónico; sin cambios devuelve `[]`. */
export function dataChangeRows(
  original: EditableValues,
  values: EditableValues,
  fields: readonly string[],
  lineNames?: Record<string, string>,
): DataChangeRow[] {
  const proposed = buildProposedData(original, values, fields)
  if (proposed === undefined) return []

  const rows: DataChangeRow[] = []
  for (const field of PROTOCOL_EDITABLE_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(proposed, field)) continue
    rows.push({
      field,
      label: EDITABLE_FIELD_LABELS[field],
      before: formatDataValue(field, original[field], lineNames),
      after: formatDataValue(field, proposed[field], lineNames),
    })
  }
  return rows
}

/** Resuelve un único grupo corregible: URL, borrador/legacy o único grupo disponible. */
export function applyUrlObservation(
  selectedIds: readonly string[],
  urlObservationId: string | null | undefined,
  available: readonly { id: string; groupId?: string | null; reviewId?: string }[],
): string[] {
  const target = available.find((observation) => observation.id === urlObservationId)
    ?? selectedIds.map((id) => available.find((observation) => observation.id === id)).find((observation) => observation !== undefined)
  const expand = (chosen: (typeof available)[number]) => available.filter((observation) =>
    observation.id === chosen.id || (chosen.groupId != null
      && observation.groupId === chosen.groupId && observation.reviewId === chosen.reviewId),
  ).map((observation) => observation.id)
  if (target) return expand(target)
  if (available.length === 0) return []
  const onlyGroup = expand(available[0])
  return onlyGroup.length === available.length ? onlyGroup : []
}
