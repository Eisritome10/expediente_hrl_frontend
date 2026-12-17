import type {
  Committee,
  CorrectionSubmission,
  Protocol,
  ProtocolFile,
  ProtocolReview,
  ResearcherProtocolReview,
} from '../../../types/entities.ts'
import { formatDateOnly } from '../../../lib/date-format.ts'
import {
  buildProtocolChangeHistory,
  NO_FIELD_CHANGES_TEXT,
  NO_FIELD_DETAIL_TEXT,
  PROTOCOL_CHANGE_KIND_LABELS,
  type ProtocolChangeEntry,
} from './protocol-change-history.ts'
import { countObservationGroups, observationCountLabel } from './observation-groups.ts'
import { correctionSubmissionOriginLabels } from './protocol-correction-submissions.ts'
import { documentDisplayNames } from './document-labels.ts'
import { documentNameUpperCase } from './document-name.ts'

/** Origen de un evento del historial general del expediente. */
export type GeneralHistoryKind = 'REGISTERED' | 'REVIEW' | 'SUBMISSION' | 'CORRECTION' | 'EDIT' | 'DOCUMENT'

/** Categoría con la que se filtra y cuenta un evento. */
export type GeneralHistoryCategory = 'REVIEWS' | 'SUBMISSIONS' | 'EDITS' | 'DOCUMENTS' | 'OTHER'

/** Filtro visible por tipo de evento; `ALL` incluye el registro del protocolo. */
export type GeneralHistoryFilter = 'ALL' | 'REVIEWS' | 'SUBMISSIONS' | 'EDITS' | 'DOCUMENTS'

/** Estado de un documento dentro del historial del expediente. */
export type DocumentHistoryEvent = 'INITIAL' | 'VERSION' | 'ADDED'

/** Estado agregado de las observaciones de un envío. */
export type SubmissionResolution = 'IN_REVIEW' | 'ACCEPTED' | 'REJECTED' | 'SUPERSEDED'

interface GeneralHistoryBase {
  id: string
  category: GeneralHistoryCategory
  createdAt: string
  author: string | null
  title: string
  summary: string
  committee: Committee | null
}

/** Dictamen del historial general: del personal o del investigador. */
export type GeneralHistoryReview = ProtocolReview | ResearcherProtocolReview

export type GeneralHistoryEntry =
  | (GeneralHistoryBase & { kind: 'REGISTERED'; ref: { protocolId: string; expedientNumber: string; receptionDate: string } })
  | (GeneralHistoryBase & { kind: 'REVIEW'; ref: { review: GeneralHistoryReview } })
  | (GeneralHistoryBase & { kind: 'SUBMISSION'; ref: { submission: CorrectionSubmission; resolution: SubmissionResolution; correctionIds: string[] } })
  | (GeneralHistoryBase & { kind: 'CORRECTION'; ref: { change: ProtocolChangeEntry } })
  | (GeneralHistoryBase & { kind: 'EDIT'; ref: { change: ProtocolChangeEntry } })
  | (GeneralHistoryBase & { kind: 'DOCUMENT'; ref: { file: ProtocolFile; event: DocumentHistoryEvent } })

export interface GeneralHistorySource {
  protocol: Pick<Protocol, 'id' | 'expedientNumber' | 'receptionDate' | 'createdAt' | 'edits' | 'corrections'>
  reviews?: readonly GeneralHistoryReview[] | null
  submissions?: readonly CorrectionSubmission[] | null
  files?: readonly ProtocolFile[] | null
}

/** Tolerancia con la que una corrección heredada se asocia al envío que la evaluó. */
export const CORRECTION_MATCH_TOLERANCE_MS = 5000

export const GENERAL_HISTORY_EMPTY_TEXT = 'Aún no hay eventos en el historial.'
export const GENERAL_HISTORY_FILTER_EMPTY_TEXT = 'No hay eventos de este tipo.'

export const GENERAL_HISTORY_FILTERS: readonly { value: GeneralHistoryFilter; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'REVIEWS', label: 'Dictámenes' },
  { value: 'SUBMISSIONS', label: 'Subsanaciones' },
  { value: 'EDITS', label: 'Ediciones' },
  { value: 'DOCUMENTS', label: 'Documentos' },
]

export const GENERAL_HISTORY_KIND_LABELS: Record<GeneralHistoryKind, string> = {
  REGISTERED: 'Registro',
  REVIEW: 'Dictamen',
  SUBMISSION: 'Subsanación',
  CORRECTION: 'Corrección',
  EDIT: 'Edición',
  DOCUMENT: 'Documento',
}

export const SUBMISSION_RESOLUTION_LABELS: Record<SubmissionResolution, string> = {
  IN_REVIEW: 'En revisión',
  ACCEPTED: 'Aceptada',
  REJECTED: 'Rechazada',
  SUPERSEDED: 'Sin efecto',
}

export const DOCUMENT_EVENT_LABELS: Record<DocumentHistoryEvent, string> = {
  INITIAL: 'Subida inicial',
  VERSION: 'Nueva versión',
  ADDED: 'Documento agregado',
}

const REVIEW_OUTCOME_LABELS: Record<ProtocolReview['outcome'], string> = {
  OBSERVED: 'Observado',
  APPROVED: 'Aprobado',
  FINALIZED: 'Finalizado',
}

const NO_COMMENT_TEXT = 'Sin comentario.'
const REVIEW_SUMMARY_MAX_CHARS = 120

/** Orden fijo de desempate entre eventos registrados a la misma hora. */
const KIND_ORDER: Record<GeneralHistoryKind, number> = {
  REVIEW: 0,
  SUBMISSION: 1,
  CORRECTION: 2,
  EDIT: 3,
  DOCUMENT: 4,
  REGISTERED: 5,
}

function numericDate(value: string | null | undefined): number | null {
  if (!value) return null
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}

function truncateText(value: string, max: number): string {
  const characters = Array.from(value)
  if (characters.length <= max) return value
  return `${characters.slice(0, max - 1).join('').trimEnd()}…`
}

function changeSummary(change: ProtocolChangeEntry): string {
  if (!change.hasDetail) return NO_FIELD_DETAIL_TEXT
  const fields = change.fields.length
  const files = change.files.length
  if (fields === 0 && files === 0) return NO_FIELD_CHANGES_TEXT
  const parts: string[] = []
  if (fields > 0) parts.push(fields === 1 ? '1 dato' : `${fields} datos`)
  if (files > 0) parts.push(files === 1 ? '1 documento' : `${files} documentos`)
  return `${parts.join(' y ')} ${fields + files === 1 ? 'modificado' : 'modificados'}`
}

function reviewSummary(review: GeneralHistoryReview): string {
  if (review.outcome === 'OBSERVED') {
    const label = observationCountLabel(countObservationGroups(review.observations ?? []))
    return review.editedAt ? `${label} · Editado` : label
  }
  const text = review.observations?.[0]?.text?.trim() ?? ''
  return text ? truncateText(text, REVIEW_SUMMARY_MAX_CHARS) : NO_COMMENT_TEXT
}

/** Estado agregado de las observaciones de un envío: en revisión, aceptada, rechazada o sin efecto. */
export function submissionResolution(submission: Pick<CorrectionSubmission, 'observations'>): SubmissionResolution {
  const observations = submission.observations ?? []
  if (observations.some((observation) => observation.status === 'IN_REVIEW')) return 'IN_REVIEW'
  const settled = observations.filter((observation) => observation.status !== 'SUPERSEDED')
  if (settled.length > 0 && settled.every((observation) => observation.status === 'ACCEPTED')) return 'ACCEPTED'
  if (observations.some((observation) => observation.status === 'REJECTED')) return 'REJECTED'
  return 'SUPERSEDED'
}

/**
 * Asocia cada corrección heredada con el envío que la evaluó: solo son candidatos los
 * envíos con al menos una observación aceptada y la distancia se mide contra la fecha
 * del envío y la de cada evaluación. A igual distancia gana el envío más reciente.
 */
export function matchCorrectionsToSubmissions(
  changes: readonly ProtocolChangeEntry[],
  submissions: readonly CorrectionSubmission[],
): Map<string, string> {
  const matches = new Map<string, string>()
  const candidates: CorrectionSubmission[] = []
  for (const submission of submissions) {
    if (!submission) continue
    if (submission.observations?.some((observation) => observation.status === 'ACCEPTED')) candidates.push(submission)
  }

  for (const change of changes) {
    if (change.kind !== 'CORRECTION') continue
    const changeAt = numericDate(change.createdAt)
    if (changeAt === null) continue

    let best: { id: string; distance: number; createdAt: number } | null = null
    for (const submission of candidates) {
      const distances: number[] = []
      const submissionAt = numericDate(submission.createdAt)
      if (submissionAt !== null) distances.push(Math.abs(changeAt - submissionAt))
      for (const observation of submission.observations ?? []) {
        if (observation.status !== 'ACCEPTED') continue
        const reviewedAt = numericDate(observation.reviewedAt)
        if (reviewedAt !== null) distances.push(Math.abs(changeAt - reviewedAt))
      }
      if (distances.length === 0) continue

      const distance = Math.min(...distances)
      if (distance > CORRECTION_MATCH_TOLERANCE_MS) continue

      const createdAt = submissionAt ?? 0
      const better = !best
        || distance < best.distance
        || (distance === best.distance && createdAt > best.createdAt)
      if (better) best = { id: submission.id, distance, createdAt }
    }

    if (best) matches.set(change.id, best.id)
  }

  return matches
}

/** Ids de archivos promovidos por una subsanación; sus versiones se ven dentro del envío. */
export function promotedFileIds(submissions: readonly CorrectionSubmission[]): Set<string> {
  const ids = new Set<string>()
  for (const submission of submissions) {
    if (!submission) continue
    for (const item of submission.files ?? []) {
      if (item?.state === 'PROMOTED' && item.file?.id) ids.add(item.file.id)
    }
  }
  return ids
}

/** Un documento es subida inicial, nueva versión o documento agregado según su versión y el primer dictamen. */
export function documentHistoryEvent(
  file: Pick<ProtocolFile, 'version' | 'createdAt'>,
  firstReviewAt: string | null,
): DocumentHistoryEvent {
  if (file.version > 1) return 'VERSION'
  const createdAt = numericDate(file.createdAt)
  const firstReview = numericDate(firstReviewAt)
  if (createdAt === null || firstReview === null) return 'INITIAL'
  return createdAt <= firstReview ? 'INITIAL' : 'ADDED'
}

/** Une, normaliza y ordena todos los eventos del expediente, del más reciente al más antiguo. */
export function buildGeneralHistory(source: GeneralHistorySource): GeneralHistoryEntry[] {
  const protocol = source.protocol
  const reviews = source.reviews ?? []
  const submissions = source.submissions ?? []
  const files = source.files ?? []

  const changes = buildProtocolChangeHistory({
    edits: protocol.edits ?? null,
    corrections: protocol.corrections ?? null,
  })
  const matches = matchCorrectionsToSubmissions(changes, submissions)
  const correctionIdsBySubmission = new Map<string, string[]>()
  for (const change of changes) {
    const submissionId = change.kind === 'CORRECTION' ? matches.get(change.id) : undefined
    if (!submissionId) continue
    const ids = correctionIdsBySubmission.get(submissionId) ?? []
    if (!ids.includes(change.id)) ids.push(change.id)
    correctionIdsBySubmission.set(submissionId, ids)
  }

  const promoted = promotedFileIds(submissions)
  const displayNames = documentDisplayNames(files.filter((file) => Boolean(file) && file.kind === 'ATTACHMENT'))
  let firstReviewAt: string | null = null
  let firstReviewValue = Number.POSITIVE_INFINITY
  for (const review of reviews) {
    const value = numericDate(review?.createdAt)
    if (value === null) continue
    if (value < firstReviewValue) {
      firstReviewValue = value
      firstReviewAt = review.createdAt
    }
  }

  const reviewTitles = new Map<string, string>()
  const reviewTotals = new Map<string, number>()
  for (const review of reviews) {
    if (!review) continue
    reviewTotals.set(review.outcome, (reviewTotals.get(review.outcome) ?? 0) + 1)
  }
  const reviewOccurrences = new Map<string, number>()
  const orderedReviews = reviews
    .map((review, index) => ({ review, index }))
    .filter((item) => item.review != null)
    .sort((a, b) => {
      const aValue = numericDate(a.review.createdAt)
      const bValue = numericDate(b.review.createdAt)
      if (aValue !== null && bValue !== null && aValue !== bValue) return aValue - bValue
      if (aValue === null && bValue !== null) return 1
      if (aValue !== null && bValue === null) return -1
      return a.index - b.index
    })
  for (const { review } of orderedReviews) {
    const position = (reviewOccurrences.get(review.outcome) ?? 0) + 1
    reviewOccurrences.set(review.outcome, position)
    const label = REVIEW_OUTCOME_LABELS[review.outcome] ?? review.outcome
    const repeated = (reviewTotals.get(review.outcome) ?? 0) > 1
    reviewTitles.set(review.id, repeated ? `Dictamen ${position}: ${label}` : `Dictamen: ${label}`)
  }

  const entries: GeneralHistoryEntry[] = [{
    id: `registered-${protocol.id}`,
    kind: 'REGISTERED',
    category: 'OTHER',
    createdAt: protocol.createdAt,
    author: null,
    title: 'Registro del protocolo',
    summary: `Expediente ${protocol.expedientNumber} · Recepción ${formatDateOnly(protocol.receptionDate)}`,
    committee: null,
    ref: {
      protocolId: protocol.id,
      expedientNumber: protocol.expedientNumber,
      receptionDate: protocol.receptionDate,
    },
  }]

  for (const review of reviews) {
    if (!review) continue
    const reviewer = review.reviewer as { fullName?: string; username?: string } | null | undefined
    entries.push({
      id: `review-${review.id}`,
      kind: 'REVIEW',
      category: 'REVIEWS',
      createdAt: review.createdAt,
      author: reviewer?.fullName || reviewer?.username || null,
      title: reviewTitles.get(review.id) ?? `Dictamen: ${REVIEW_OUTCOME_LABELS[review.outcome] ?? review.outcome}`,
      summary: reviewSummary(review),
      committee: review.committee ?? null,
      ref: { review },
    })
  }

  for (const submission of submissions) {
    if (!submission) continue
    const resolution = submissionResolution(submission)
    entries.push({
      id: `submission-${submission.id}`,
      kind: 'SUBMISSION',
      category: 'SUBMISSIONS',
      createdAt: submission.createdAt,
      author: submission.submittedBy?.fullName?.trim() || null,
      title: submission.kind === 'DISCHARGE' ? 'Descargo' : 'Subsanación',
      summary: `${correctionSubmissionOriginLabels[submission.origin] ?? ''} · ${SUBMISSION_RESOLUTION_LABELS[resolution]}`,
      committee: submission.observations?.[0]?.committee ?? null,
      ref: {
        submission,
        resolution,
        correctionIds: correctionIdsBySubmission.get(submission.id) ?? [],
      },
    })
  }

  for (const change of changes) {
    if (change.kind === 'CORRECTION' && matches.has(change.id)) continue
    entries.push({
      id: change.id,
      kind: change.kind,
      category: change.kind === 'EDIT' ? 'EDITS' : 'SUBMISSIONS',
      createdAt: change.createdAt,
      author: change.author,
      title: PROTOCOL_CHANGE_KIND_LABELS[change.kind],
      summary: changeSummary(change),
      committee: null,
      ref: { change },
    })
  }

  for (const file of files) {
    if (!file) continue
    if (file.kind !== 'ATTACHMENT') continue
    if (promoted.has(file.id)) continue
    const event = documentHistoryEvent(file, firstReviewAt)
    entries.push({
      id: `document-${file.id}`,
      kind: 'DOCUMENT',
      category: 'DOCUMENTS',
      createdAt: file.createdAt,
      author: file.uploadedBy?.fullName ?? null,
      title: DOCUMENT_EVENT_LABELS[event],
      summary: `${documentNameUpperCase(file.documentName ? displayNames.get(file.id) ?? file.documentName : 'Documento')} · v${file.version} · ${file.originalName}`,
      committee: null,
      ref: { file, event },
    })
  }

  return entries.sort((a, b) => {
    const aValue = numericDate(a.createdAt)
    const bValue = numericDate(b.createdAt)
    if (aValue !== null && bValue !== null && aValue !== bValue) return bValue - aValue
    if (aValue === null && bValue !== null) return 1
    if (aValue !== null && bValue === null) return -1
    const byKind = KIND_ORDER[a.kind] - KIND_ORDER[b.kind]
    return byKind !== 0 ? byKind : b.id.localeCompare(a.id)
  })
}

/** Filtra por categoría; `ALL` conserva también el registro del protocolo. */
export function filterGeneralHistory(
  entries: readonly GeneralHistoryEntry[],
  filter: GeneralHistoryFilter,
): GeneralHistoryEntry[] {
  return filter === 'ALL' ? [...entries] : entries.filter((entry) => entry.category === filter)
}

/** Conteo de eventos por filtro, incluido el total. */
export function countGeneralHistory(entries: readonly GeneralHistoryEntry[]): Record<GeneralHistoryFilter, number> {
  const counts: Record<GeneralHistoryFilter, number> = {
    ALL: entries.length,
    REVIEWS: 0,
    SUBMISSIONS: 0,
    EDITS: 0,
    DOCUMENTS: 0,
  }
  for (const entry of entries) {
    if (entry.category !== 'OTHER') counts[entry.category] += 1
  }
  return counts
}
