import { apiFetch, apiFetchBlob } from '@/api/client'
import type { CorrectionSubmission, ProtocolFile } from '@/types/entities'

export type ProtocolFilesScope = 'staff' | 'mine'

export interface SubmitCorrectionInput {
  file: File
  detail: string
  observationIds: string[]
}

export interface RegisterCorrectionInput {
  detail: string
  observationIds: string[]
  resolution: 'IN_REVIEW' | 'ACCEPTED'
  file?: File
}

export function registerCorrection(protocolId: string, { detail, observationIds, resolution, file }: RegisterCorrectionInput) {
  const body = new FormData()
  body.append('detail', detail)
  observationIds.forEach((observationId) => body.append('observationIds', observationId))
  body.append('resolution', resolution)
  if (file) body.append('file', file)
  return apiFetch<CorrectionSubmission>(`${filesPath(protocolId, 'staff')}/submissions`, { method: 'POST', body, skipConfirm: true })
}

function filesPath(id: string, scope: ProtocolFilesScope) {
  return `/protocols/${scope === 'mine' ? 'mine/' : ''}${id}/files`
}

export function listProtocolFiles(protocolId: string, scope: ProtocolFilesScope) {
  return apiFetch<ProtocolFile[]>(filesPath(protocolId, scope))
}

export function downloadProtocolFile(protocolId: string, fileId: string, scope: ProtocolFilesScope) {
  return apiFetchBlob(`${filesPath(protocolId, scope)}/${fileId}/download`)
}

export function listSubmissions(protocolId: string, scope: ProtocolFilesScope) {
  const path = scope === 'mine' ? `/protocols/mine/${protocolId}/submissions` : `${filesPath(protocolId, scope)}/submissions`
  return apiFetch<CorrectionSubmission[]>(path)
}

export function uploadProtocolFile(id: string, file: File) {
  const body = new FormData()
  body.append('file', file)
  return apiFetch<ProtocolFile>(`${filesPath(id, 'staff')}/protocol`, { method: 'PUT', body, skipConfirm: true })
}

export function uploadAttachmentFile(id: string, documentName: string, file: File) {
  const body = new FormData()
  body.append('file', file)
  body.append('documentName', documentName)
  return apiFetch<ProtocolFile>(`${filesPath(id, 'staff')}/attachment`, { method: 'PUT', body, skipConfirm: true })
}

export function uploadReviewReport(id: string, reviewId: string, file: File) {
  const body = new FormData()
  body.append('file', file)
  return apiFetch<ProtocolFile>(`${filesPath(id, 'staff')}/reviews/${reviewId}/report`, { method: 'PUT', body, skipConfirm: true })
}

export function submitCorrection(id: string, { file, detail, observationIds }: SubmitCorrectionInput) {
  const body = new FormData()
  body.append('file', file)
  body.append('detail', detail)
  observationIds.forEach((observationId) => body.append('observationIds', observationId))
  return apiFetch<CorrectionSubmission>(`/protocols/mine/${id}/submissions`, { method: 'POST', body, skipConfirm: true })
}

export interface AssessCorrectionInput {
  submissionId: string
  observationId: string
  decision: 'ACCEPTED' | 'REJECTED'
  detail: string
  file?: File
}

export interface AssessCorrectionGroupInput extends Omit<AssessCorrectionInput, 'observationId'> {
  observationIds: string[]
}

export function assessCorrectionGroup(protocolId: string, { submissionId, observationIds, decision, detail, file }: AssessCorrectionGroupInput) {
  const body = new FormData()
  observationIds.forEach((observationId) => body.append('observationIds', observationId))
  body.append('decision', decision)
  body.append('detail', detail)
  if (file) body.append('file', file)
  return apiFetch<CorrectionSubmission>(`${filesPath(protocolId, 'staff')}/submissions/${submissionId}/assessment`, { method: 'PUT', body, skipConfirm: true })
}
export function assessCorrection(id: string, { submissionId, observationId, decision, detail, file }: AssessCorrectionInput) {
  const body = new FormData()
  body.append('decision', decision)
  body.append('detail', detail)
  if (file) body.append('file', file)
  return apiFetch<CorrectionSubmission>(`${filesPath(id, 'staff')}/submissions/${submissionId}/observations/${observationId}/assessment`, { method: 'PUT', body, skipConfirm: true })
}
