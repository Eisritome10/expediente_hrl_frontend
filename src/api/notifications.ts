import { apiFetch } from '@/api/client'
import type { AppNotification } from '@/types/entities'

export function listMyNotifications(): Promise<AppNotification[]> {
  return apiFetch<AppNotification[]>('/notifications/mine')
}
