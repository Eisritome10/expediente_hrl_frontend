import { apiFetch, apiFetchBlob } from '@/api/client'
import { buildCorrectionFormData, type CorrectionEntry } from '@/features/protocolos/components/correction-submission-files'
import type { CorrectionSubmission, ProtocolFile, UpdateProtocolInput } from '@/types/entities'

export type ProtocolFilesScope = 'staff' | 'mine'

export interface SubmitCorrectionInput {
  detail: string
  observationIds: string[]
  entries: CorrectionEntry[]
  proposedData?: Record<string, string | boolean>
}

export interface RegisterCorrectionInput {
  kind?: 'CORRECTION' | 'DISCHARGE'
  detail: string
  observationIds: string[]
  resolution: 'IN_REVIEW' | 'ACCEPTED'
  entries: CorrectionEntry[]
  proposedData?: Record<string, string | boolean>
}

export function registerCorrection(protocolId: string, { kind = 'CORRECTION', detail, observationIds, resolution, entries, proposedData }: RegisterCorrectionInput) {
  const body = buildCorrectionFormData({ detail, observationIds, resolution, entries: kind === 'DISCHARGE' ? [] : entries, proposedData: kind === 'DISCHARGE' ? undefined : proposedData })
  body.set('kind', kind)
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

export function uploadAttachmentFile(id: string, documentName: string, file: File, documentType?: string | null) {
  const body = new FormData()
  body.append('file', file)
  body.append('documentName', documentName)
  if (documentType?.trim()) body.append('documentType', documentType.trim())
  return apiFetch<ProtocolFile>(`${filesPath(id, 'staff')}/attachment`, { method: 'PUT', body, skipConfirm: true })
}

export function addAttachmentFile(id: string, name: string | null, file: File, documentType?: string | null) {
  const body = new FormData()
  body.append('file', file)
  if (name !== null) body.append('documentName', name)
  if (documentType?.trim()) body.append('documentType', documentType.trim())
  return apiFetch<ProtocolFile>(`${filesPath(id, 'staff')}/attachments`, { method: 'POST', body, skipConfirm: true })
}

export function renameProtocolFile(id: string, fileId: string, name: string, documentType?: string | null) {
  return apiFetch<ProtocolFile>(`${filesPath(id, 'staff')}/${fileId}`, {
    method: 'PATCH',
    body: { name, ...(documentType !== undefined ? { documentType } : {}) },
    skipConfirm: true,
  })
}

export type ProtocolFileDeleteResult = {
  outcome: 'DELETED' | 'ARCHIVED'
  fileId: string
}

export async function deleteProtocolFile(id: string, fileId: string): Promise<ProtocolFileDeleteResult> {
  const response = await apiFetch<{ mode: 'DELETED' | 'ARCHIVED' }>(`${filesPath(id, 'staff')}/${fileId}`, { method: 'DELETE', skipConfirm: true })
  return { outcome: response.mode, fileId }
}

export function submitCorrection(id: string, { detail, observationIds, entries, proposedData }: SubmitCorrectionInput) {
  const body = buildCorrectionFormData({ detail, observationIds, entries, proposedData })
  return apiFetch<CorrectionSubmission>(`/protocols/mine/${id}/submissions`, { method: 'POST', body, skipConfirm: true })
}

export interface AssessCorrectionInput {
  submissionId: string
  observationId: string
  decision: 'ACCEPTED' | 'REJECTED'
  detail: string
  file?: File
  protocolPatch?: UpdateProtocolInput
}

export interface AssessCorrectionGroupInput extends Omit<AssessCorrectionInput, 'observationId'> {
  observationIds: string[]
}

export function assessCorrectionGroup(protocolId: string, { submissionId, observationIds, decision, detail, file, protocolPatch }: AssessCorrectionGroupInput) {
  const body = new FormData()
  observationIds.forEach((observationId) => body.append('observationIds', observationId))
  body.append('decision', decision)
  body.append('detail', detail)
  if (file) body.append('file', file)
  if (protocolPatch && Object.keys(protocolPatch).length > 0) body.append('protocolPatch', JSON.stringify(protocolPatch))
  return apiFetch<CorrectionSubmission>(`${filesPath(protocolId, 'staff')}/submissions/${submissionId}/assessment`, { method: 'PUT', body, skipConfirm: true })
}
export function assessCorrection(id: string, { submissionId, observationId, decision, detail, file, protocolPatch }: AssessCorrectionInput) {
  const body = new FormData()
  body.append('decision', decision)
  body.append('detail', detail)
  if (file) body.append('file', file)
  if (protocolPatch && Object.keys(protocolPatch).length > 0) body.append('protocolPatch', JSON.stringify(protocolPatch))
  return apiFetch<CorrectionSubmission>(`${filesPath(id, 'staff')}/submissions/${submissionId}/observations/${observationId}/assessment`, { method: 'PUT', body, skipConfirm: true })
}

export function submitDischarge(protocolId: string, observationId: string, detail: string) {
  return apiFetch<CorrectionSubmission>(`/protocols/mine/${protocolId}/observations/${observationId}/discharge`, { method: 'POST', body: { detail }, skipConfirm: true })
}
