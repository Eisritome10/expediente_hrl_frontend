import { apiFetch, apiFetchBlob } from '@/api/client'
import type { CreateTeamMemberInput, TeamMember, UpdateTeamMemberInput } from '@/types/entities'

function toFormData(payload: CreateTeamMemberInput | UpdateTeamMemberInput): FormData {
  const form = new FormData()
  if (payload.name !== undefined) form.append('name', payload.name)
  if (payload.position !== undefined) form.append('position', payload.position)
  if (payload.profile !== undefined) form.append('profile', payload.profile)
  if (payload.detail !== undefined) form.append('detail', payload.detail ?? '')
  if (payload.sortOrder !== undefined) form.append('sortOrder', String(payload.sortOrder))
  if (payload.isVisible !== undefined) form.append('isVisible', String(payload.isVisible))
  if (payload.photo) form.append('photo', payload.photo)
  return form
}

export function listTeamMembers() {
  return apiFetch<TeamMember[]>('/team-members')
}

export function createTeamMember(payload: CreateTeamMemberInput) {
  return apiFetch<TeamMember>('/team-members', { method: 'POST', body: toFormData(payload) })
}

export function updateTeamMember(id: string, payload: UpdateTeamMemberInput) {
  return apiFetch<TeamMember>(`/team-members/${id}`, { method: 'PATCH', body: toFormData(payload) })
}

export function deleteTeamMember(id: string) {
  return apiFetch<void>(`/team-members/${id}`, { method: 'DELETE', skipConfirm: true })
}

export function getTeamMemberPhotoBlob(id: string) {
  return apiFetchBlob(`/team-members/${id}/photo`)
}
