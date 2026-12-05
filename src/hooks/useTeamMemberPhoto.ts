import { useEffect, useState } from 'react'
import { getTeamMemberPhotoBlob } from '@/api/team-members'
import type { TeamMember } from '@/types/entities'

const photoCache = new Map<string, string>()

export function useTeamMemberPhoto(member: Pick<TeamMember, 'id' | 'photoUrl' | 'updatedAt'>) {
  const [src, setSrc] = useState<string | null>(null)
  const key = member.photoUrl ? `${member.id}:${member.updatedAt}` : null

  useEffect(() => {
    if (!key || !member.photoUrl) {
      setSrc(null)
      return
    }
    const cached = photoCache.get(key)
    if (cached) {
      setSrc(cached)
      return
    }
    let objectUrl: string | null = null
    let cancelled = false
    void getTeamMemberPhotoBlob(member.id)
      .then((blob) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        photoCache.set(key, objectUrl)
        setSrc(objectUrl)
      })
      .catch(() => {
        if (!cancelled) setSrc(null)
      })
    return () => {
      cancelled = true
      void objectUrl
    }
  }, [key, member.id, member.photoUrl])

  return src
}
