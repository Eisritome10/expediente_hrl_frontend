import { apiFetch, apiFetchBlob } from '@/api/client'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import type {
  CorrectionDraft,
  CorrectionDraftFile,
  CorrectionDraftItemInput,
  CorrectionDraftPayload,
  CorrectionDraftStep,
  CorrectionSubmission,
} from '@/types/entities'

export type SaveCorrectionDraftInput = Partial<Pick<CorrectionDraftPayload, 'observationIds' | 'detail' | 'resolution' | 'step' | 'maxStep'>> & {
  proposedData?: Record<string, string | boolean>
}

export interface SubmitCorrectionDraftInput {
  detail: string
  observationIds: string[]
  proposedData?: Record<string, string | boolean>
  resolution?: 'IN_REVIEW' | 'ACCEPTED'
  step?: CorrectionDraftStep
  maxStep?: CorrectionDraftStep
}

function draftPath(protocolId: string, scope: ProtocolFilesScope) {
  const base = scope === 'mine'
    ? `/protocols/mine/${encodeURIComponent(protocolId)}`
    : `/protocols/${encodeURIComponent(protocolId)}`
  return `${base}/correction-draft`
}

function withoutUndefined<T extends object>(body: T) {
  return Object.fromEntries(Object.entries(body as Record<string, unknown>).filter(([, value]) => value !== undefined))
}

/** Un tipo de documento vacío no viaja; el backend lo interpreta como «sin tipo». */
function itemBody(item: CorrectionDraftItemInput) {
  const body = withoutUndefined(item)
  if (typeof body.documentType === 'string' && body.documentType.trim() === '') delete body.documentType
  return body
}

export function getCorrectionDraft(protocolId: string, scope: ProtocolFilesScope, touch = false) {
  const query = touch ? '?touch=true' : ''
  return apiFetch<CorrectionDraft>(`${draftPath(protocolId, scope)}${query}`, { skipConfirm: true })
}

export function saveCorrectionDraftPayload(protocolId: string, scope: ProtocolFilesScope, payload: SaveCorrectionDraftInput) {
  return apiFetch<CorrectionDraft>(draftPath(protocolId, scope), {
    method: 'PUT',
    body: withoutUndefined(payload),
    skipConfirm: true,
  })
}

export function uploadCorrectionDraftFile(protocolId: string, scope: ProtocolFilesScope, file: File, item: CorrectionDraftItemInput) {
  const body = new FormData()
  body.append('file', file)
  body.append('action', item.action)
  if (item.targetFileId !== undefined) body.append('targetFileId', item.targetFileId)
  if (item.documentName !== undefined) body.append('documentName', item.documentName)
  if (item.documentType != null && item.documentType.trim() !== '') body.append('documentType', item.documentType)
  return apiFetch<CorrectionDraftFile>(`${draftPath(protocolId, scope)}/files`, { method: 'POST', body, skipConfirm: true })
}

export function updateCorrectionDraftFile(protocolId: string, scope: ProtocolFilesScope, fileId: string, item: CorrectionDraftItemInput, originalName?: string) {
  const body = originalName === undefined ? itemBody(item) : { ...itemBody(item), originalName }
  return apiFetch<CorrectionDraftFile>(`${draftPath(protocolId, scope)}/files/${encodeURIComponent(fileId)}`, {
    method: 'PATCH',
    body,
    skipConfirm: true,
  })
}

export function deleteCorrectionDraftFile(protocolId: string, scope: ProtocolFilesScope, fileId: string) {
  return apiFetch<void>(`${draftPath(protocolId, scope)}/files/${encodeURIComponent(fileId)}`, { method: 'DELETE', skipConfirm: true })
}

export function discardCorrectionDraft(protocolId: string, scope: ProtocolFilesScope) {
  return apiFetch<void>(draftPath(protocolId, scope), { method: 'DELETE', skipConfirm: true })
}

export function downloadCorrectionDraftFile(protocolId: string, scope: ProtocolFilesScope, fileId: string) {
  return apiFetchBlob(`${draftPath(protocolId, scope)}/files/${encodeURIComponent(fileId)}/download`)
}

export function submitCorrectionDraft(protocolId: string, scope: ProtocolFilesScope, input: SubmitCorrectionDraftInput) {
  return apiFetch<CorrectionSubmission>(`${draftPath(protocolId, scope)}/submit`, {
    method: 'POST',
    body: withoutUndefined(input),
    skipConfirm: true,
  })
}
