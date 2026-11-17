import type { SessionUser } from '@/types/auth'

export function getUserDisplayName(user: Pick<SessionUser, 'firstName' | 'fullName'> | null | undefined): string {
  if (!user) return 'Usuario'
  if (user.firstName?.trim()) return user.firstName.trim()
  if (user.fullName?.trim()) return user.fullName.trim().split(/\s+/)[0]
  return 'Usuario'
}
