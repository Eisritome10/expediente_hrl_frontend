import { useQuery } from '@tanstack/react-query'
import { listAuditLogs } from '@/api/audit-logs'
import type { ListAuditLogsParams } from '@/types/entities'

export const AUDIT_LOGS_POLL_INTERVAL_MS = 60_000

export function useAuditLogsList(params: ListAuditLogsParams & { page: number; limit: number }) {
  return useQuery({
    queryKey: ['audit-logs', 'list', params],
    queryFn: () => listAuditLogs(params),
    placeholderData: (previous) => previous,
    refetchInterval: AUDIT_LOGS_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  })
}
