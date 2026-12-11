import type {
  AppliedProtocolFieldChange,
  AppliedSubmissionChanges,
  AppliedSubmissionFileChange,
  ProtocolCorrection,
  ProtocolEdit,
} from '../../../types/entities.ts'
import { formatDateOnly } from '../../../lib/date-format.ts'

/** Origen de una entrada del historial de cambios del protocolo. */
export type ProtocolChangeKind = 'EDIT' | 'CORRECTION'

export const PROTOCOL_CHANGE_KIND_LABELS: Record<ProtocolChangeKind, string> = {
  EDIT: 'Edición del comité',
  CORRECTION: 'Observación corregida',
}

export const NO_FIELD_DETAIL_TEXT = 'Sin detalle de campos registrado'
export const NO_FIELD_CHANGES_TEXT = 'No se modificaron datos del protocolo'
export const UNKNOWN_CHANGE_AUTHOR = 'Personal OADI'

export interface ProtocolChangeEntry {
  id: `edit-${string}` | `correction-${string}`
  kind: ProtocolChangeKind
  label: string
  createdAt: string
  author: string
  comment: string | null
  hasDetail: boolean
  fields: AppliedProtocolFieldChange[]
  files: AppliedSubmissionFileChange[]
}

export interface AppliedChangesView {
  hasDetail: boolean
  fields: AppliedProtocolFieldChange[]
  files: AppliedSubmissionFileChange[]
}

export interface ProtocolChangeHistorySource {
  edits?: ProtocolEdit[] | null
  corrections?: ProtocolCorrection[] | null
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

/** Una fecha de calendario se presenta legible; cualquier otro valor queda igual. */
export function formatChangeDisplay(value: string): string {
  return DATE_ONLY.test(value) ? formatDateOnly(value) : value
}

/** Interpreta el diff persistido: `null` es un registro antiguo sin detalle. */
export function normalizeAppliedChanges(value: unknown): AppliedChangesView {
  if (value === null || value === undefined || typeof value !== 'object') {
    return { hasDetail: false, fields: [], files: [] }
  }

  const record = value as Partial<AppliedSubmissionChanges>
  return {
    hasDetail: true,
    fields: Array.isArray(record.fields) ? record.fields : [],
    files: Array.isArray(record.files) ? record.files : [],
  }
}

function presentFields(fields: AppliedProtocolFieldChange[]): AppliedProtocolFieldChange[] {
  return fields.map((field) => ({
    ...field,
    previousDisplay: formatChangeDisplay(field.previousDisplay),
    nextDisplay: formatChangeDisplay(field.nextDisplay),
  }))
}

/** Construye el historial unificado de ediciones y correcciones, del más reciente al más antiguo. */
export function buildProtocolChangeHistory(source: ProtocolChangeHistorySource = {}): ProtocolChangeEntry[] {
  const entries: ProtocolChangeEntry[] = []

  for (const edit of source.edits ?? []) {
    if (!edit) continue
    const changes = normalizeAppliedChanges(edit.changes)
    entries.push({
      id: `edit-${edit.id}`,
      kind: 'EDIT',
      label: PROTOCOL_CHANGE_KIND_LABELS.EDIT,
      createdAt: edit.createdAt,
      author: edit.editedByName,
      comment: null,
      hasDetail: changes.hasDetail,
      fields: presentFields(changes.fields),
      files: changes.files,
    })
  }

  for (const correction of source.corrections ?? []) {
    if (!correction) continue
    const changes = normalizeAppliedChanges(correction.appliedChanges)
    entries.push({
      id: `correction-${correction.id}`,
      kind: 'CORRECTION',
      label: PROTOCOL_CHANGE_KIND_LABELS.CORRECTION,
      createdAt: correction.createdAt,
      author: correction.registeredByName || UNKNOWN_CHANGE_AUTHOR,
      comment: correction.comment?.trim() || null,
      hasDetail: changes.hasDetail,
      fields: presentFields(changes.fields),
      files: changes.files,
    })
  }

  return entries.sort((a, b) => {
    const byDate = b.createdAt.localeCompare(a.createdAt)
    return byDate !== 0 ? byDate : b.id.localeCompare(a.id)
  })
}

/** Texto de respaldo cuando la entrada no trae detalle o no registra cambios. */
export function protocolChangeEmptyText(entry: ProtocolChangeEntry): string | null {
  if (!entry.hasDetail) return NO_FIELD_DETAIL_TEXT
  if (entry.fields.length === 0 && entry.files.length === 0) return NO_FIELD_CHANGES_TEXT
  return null
}
