import { apiFetch, apiFetchBlob } from '@/api/client'
import type { Committee, ProtocolReview, ReviewDraft, ReviewDraftPayload } from '@/types/entities'

export type SaveReviewDraftInput = Partial<ReviewDraftPayload>

export interface SubmitReviewDraftInput {
  observations: {
    typeId: string
    text: string
    fileId?: string
    requiresNewDocument?: boolean
    requestedDocumentName?: string
    editableFields?: string[]
    groupId?: string
  }[]
}

function draftPath(protocolId: string, committee: Committee) {
  return `/protocols/${encodeURIComponent(protocolId)}/review-draft/${encodeURIComponent(committee)}`
}

function withoutUndefined<T extends object>(body: T) {
  return Object.fromEntries(Object.entries(body as Record<string, unknown>).filter(([, value]) => value !== undefined))
}

export function getReviewDraft(protocolId: string, committee: Committee, touch = false) {
  return apiFetch<ReviewDraft>(`${draftPath(protocolId, committee)}${touch ? '?touch=true' : ''}`, { skipConfirm: true })
}

export function saveReviewDraftPayload(protocolId: string, committee: Committee, payload: SaveReviewDraftInput) {
  return apiFetch<ReviewDraft>(draftPath(protocolId, committee), {
    method: 'PUT', body: withoutUndefined(payload), skipConfirm: true,
  })
}

export function uploadReviewDraftReport(protocolId: string, committee: Committee, file: File) {
  const body = new FormData()
  body.append('file', file)
  return apiFetch<ReviewDraft>(`${draftPath(protocolId, committee)}/report`, { method: 'POST', body, skipConfirm: true })
}

export function deleteReviewDraftReport(protocolId: string, committee: Committee) {
  return apiFetch<void>(`${draftPath(protocolId, committee)}/report`, { method: 'DELETE', skipConfirm: true })
}

export function discardReviewDraft(protocolId: string, committee: Committee) {
  return apiFetch<void>(draftPath(protocolId, committee), { method: 'DELETE', skipConfirm: true })
}

export function submitReviewDraft(protocolId: string, committee: Committee, input: SubmitReviewDraftInput) {
  return apiFetch<ProtocolReview>(`${draftPath(protocolId, committee)}/submit`, {
    method: 'POST', body: withoutUndefined(input), skipConfirm: true,
  })
}

export function downloadReviewDraftReport(protocolId: string, committee: Committee) {
  return apiFetchBlob(`${draftPath(protocolId, committee)}/report/download`)
}
