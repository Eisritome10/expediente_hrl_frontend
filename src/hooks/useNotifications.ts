import { useQuery } from '@tanstack/react-query'
import { listMyNotifications } from '@/api/notifications'
import { useAuth } from '@/hooks/useAuth'

export const NOTIFICATIONS_POLL_INTERVAL_MS = 60_000

export function useMyNotifications() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['notifications', 'mine'],
    queryFn: listMyNotifications,
    enabled: user != null,
    refetchInterval: NOTIFICATIONS_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  })
}
