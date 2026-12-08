import { apiFetch, apiFetchBlob } from '@/api/client'
import type { PromoteProtocolDraftResult, ProtocolDraftFile } from '@/types/entities'

function draftsPath(draftId: string) {
  return `/protocol-drafts/${encodeURIComponent(draftId)}`
}

export function listProtocolDraftFiles(draftId: string) {
  return apiFetch<ProtocolDraftFile[]>(`${draftsPath(draftId)}/files`, { skipConfirm: true })
}

export function uploadProtocolDraftProtocol(draftId: string, file: File, name: string) {
  const body = new FormData()
  body.append('file', file)
  body.append('name', name)
  return apiFetch<ProtocolDraftFile>(`${draftsPath(draftId)}/files/protocol`, { method: 'PUT', body, skipConfirm: true })
}

export function uploadProtocolDraftAttachment(draftId: string, file: File, name: string, documentType?: string | null) {
  const body = new FormData()
  body.append('file', file)
  body.append('name', name)
  if (documentType?.trim()) body.append('documentType', documentType.trim())
  return apiFetch<ProtocolDraftFile>(`${draftsPath(draftId)}/files/attachments`, { method: 'POST', body, skipConfirm: true })
}

export function renameProtocolDraftFile(draftId: string, fileId: string, name: string, documentType?: string | null) {
  return apiFetch<ProtocolDraftFile>(`${draftsPath(draftId)}/files/${encodeURIComponent(fileId)}`, {
    method: 'PATCH',
    body: { name, ...(documentType !== undefined ? { documentType } : {}) },
    skipConfirm: true,
  })
}

export function deleteProtocolDraftFile(draftId: string, fileId: string) {
  return apiFetch<void>(`${draftsPath(draftId)}/files/${encodeURIComponent(fileId)}`, { method: 'DELETE', skipConfirm: true })
}

export function discardProtocolDraftFiles(draftId: string) {
  return apiFetch<void>(draftsPath(draftId), { method: 'DELETE', skipConfirm: true })
}

export function downloadProtocolDraftFile(draftId: string, fileId: string) {
  return apiFetchBlob(`${draftsPath(draftId)}/files/${encodeURIComponent(fileId)}/download`)
}

export function promoteProtocolDraft(draftId: string, protocolId: string) {
  return apiFetch<PromoteProtocolDraftResult>(`${draftsPath(draftId)}/promote`, { method: 'POST', body: { protocolId }, skipConfirm: true })
}
