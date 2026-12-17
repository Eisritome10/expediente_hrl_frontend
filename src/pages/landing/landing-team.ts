// Helpers del equipo público de la landing, movidos desde LandingPage.tsx.

import { apiAssetUrl } from '@/api/client'
import type { PublicTeam, PublicTeamMember } from '@/api/public-team'
import { STAFF_GROUPS, type TeamMember } from '@/pages/landing/landing-content'

export type TeamStatus = 'loading' | 'ready' | 'error'

export const EMPTY_TEAM: PublicTeam = { OADI: [], CIC: [], CIEI: [], DEVELOPER: [] }

/** Con pocas personas el carrusel deja huecos: hasta este número se muestran en una fila fija. */
export const MAX_STATIC_MEMBERS = 3

export interface TeamGroupView {
  id: string
  title: string
  description: string
  members: TeamMember[]
}

export function toTeamMember(member: PublicTeamMember): TeamMember {
  return {
    name: member.name,
    role: member.position,
    detail: member.detail ?? undefined,
    photo: member.photoUrl ? apiAssetUrl(member.photoUrl) : undefined,
  }
}

export function visibleMembers(members: PublicTeamMember[] | undefined): TeamMember[] {
  return (members ?? []).filter((member) => member.isVisible).map(toTeamMember)
}

export function initialsOf(name: string): string {
  return (
    name
      .replace(/^(dra?|lic|abog|mg|mag)\.?\s+/i, '')
      .replace(/[^\p{L}\s]/gu, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0])
      .join('')
      .toUpperCase() || 'HRL'
  )
}

export function buildStaffGroups(team: PublicTeam): TeamGroupView[] {
  return STAFF_GROUPS.map((group) => ({
    id: group.id,
    title: group.title,
    description: group.description,
    members: visibleMembers(team[group.profile]),
  })).filter((group) => group.members.length > 0)
}
