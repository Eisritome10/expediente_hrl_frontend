import { apiFetch } from '@/api/client'
import type { Paginated } from '@/types/common'
import type { AuditLog, ListAuditLogsParams } from '@/types/entities'

export function listAuditLogs(params: ListAuditLogsParams = {}): Promise<Paginated<AuditLog>> {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  if (params.resourceType) query.set('resourceType', params.resourceType)
  if (params.action) query.set('action', params.action)
  if (params.actorId) query.set('actorId', params.actorId)
  if (params.dateFrom) query.set('dateFrom', params.dateFrom)
  if (params.dateTo) query.set('dateTo', params.dateTo)
  const qs = query.toString()
  return apiFetch<Paginated<AuditLog>>(`/audit-logs${qs ? `?${qs}` : ''}`)
}
