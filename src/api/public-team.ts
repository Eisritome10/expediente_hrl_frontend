import { apiFetch } from '@/api/client'

export interface PublicTeamMember {
  id: string
  name: string
  position: string
  detail: string | null
  photoUrl: string | null
  isVisible: boolean
  sortOrder: number
}

export interface PublicTeam {
  OADI: PublicTeamMember[]
  CIC: PublicTeamMember[]
  CIEI: PublicTeamMember[]
  DEVELOPER: PublicTeamMember[]
}

export function listPublicTeam() {
  return apiFetch<PublicTeam>('/public/team', { auth: false })
}
