import type { SessionUser } from '@/types/auth'

export function getUserDisplayName(user: Pick<SessionUser, 'fullName' | 'username'> | null | undefined): string {
  if (!user) return 'Usuario'
  if (typeof user.fullName === 'string' && user.fullName.trim()) return user.fullName.trim()
  return user.username
}
