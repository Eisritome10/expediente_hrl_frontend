import { useState } from 'react'
import { FunnelIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { DateRangePicker } from '@/components/ui/DateRangePicker'
import type { DateRangeValue } from '@/components/ui/DateRangePicker'
import { Dialog } from '@/components/ui/Dialog'
import { Select } from '@/components/ui/Input'
import { Pagination } from '@/components/ui/Pagination'
import { Table, TableBody, TableEmptyState, TableHead, TableRow, TableSkeletonRows, TableTd, TableTh } from '@/components/ui/Table'
import { useAuditLogsList } from '@/hooks/useAuditLogs'
import {
  AUDIT_ACTION_LABELS,
  AUDIT_ACTION_TONES,
  AUDIT_RESOURCE_LABELS,
  FILTERABLE_AUDIT_RESOURCES,
  formatAuditValue,
  getAuditFieldLabel,
} from '@/pages/audit-logs/audit-log-labels'
import type { AuditAction, AuditLog, AuditResourceType } from '@/types/entities'

const PAGE_SIZE = 15
const dateFormatter = new Intl.DateTimeFormat('es-PE', { dateStyle: 'short', timeStyle: 'medium' })
const FILTERABLE_AUDIT_ACTIONS: AuditAction[] = ['CREATE', 'UPDATE', 'DELETE']

export function AuditLogsListPage() {
  const [page, setPage] = useState(1)
  const [resourceType, setResourceType] = useState<AuditResourceType | ''>('')
  const [action, setAction] = useState<AuditAction | ''>('')
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' })
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null)

  const { from, to } = dateRange
  const dateFrom = from ? new Date(`${from}T00:00:00`).toISOString() : undefined
  const dateTo = to ? new Date(`${to}T23:59:59.999`).toISOString() : undefined
  const hasFilters = Boolean(resourceType || action || from || to)

  const { data, isPending, isError } = useAuditLogsList({
    page,
    limit: PAGE_SIZE,
    resourceType: resourceType || undefined,
    action: action || undefined,
    dateFrom,
    dateTo,
  })
  const auditLogs = data?.data ?? []

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-text">Auditoría</h1>
          <p className="text-sm text-text-muted">Historial de cambios realizados por los usuarios</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex items-center gap-2">
          <FunnelIcon size={16} className="shrink-0 text-text-muted" aria-hidden />
          <Select
            value={resourceType}
            onChange={(event) => {
              setResourceType(event.target.value as AuditResourceType | '')
              setPage(1)
            }}
            aria-label="Filtrar por tipo de recurso"
            className="w-full text-sm sm:w-56"
          >
            <option value="">Todos los recursos</option>
            {FILTERABLE_AUDIT_RESOURCES.map((resource) => (
              <option key={resource} value={resource}>
                {AUDIT_RESOURCE_LABELS[resource]}
              </option>
            ))}
          </Select>
        </div>
        <Select
          value={action}
          onChange={(event) => {
            setAction(event.target.value as AuditAction | '')
            setPage(1)
          }}
          aria-label="Filtrar por acción"
          className="w-full text-sm sm:w-48"
        >
          <option value="">Todas las acciones</option>
          {FILTERABLE_AUDIT_ACTIONS.map((auditAction) => (
            <option key={auditAction} value={auditAction}>
              {AUDIT_ACTION_LABELS[auditAction]}
            </option>
          ))}
        </Select>
        <DateRangePicker
          value={dateRange}
          onChange={(value) => {
            setDateRange(value)
            setPage(1)
          }}
          placeholder="Rango de fechas"
          aria-label="Filtrar por rango de fechas"
          className="w-full text-sm sm:w-64"
        />
      </div>

      {isError ? (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          <WarningCircleIcon size={18} className="shrink-0" />
          No se pudo cargar el historial de auditoría. Verifica tu conexión e intenta nuevamente.
        </div>
      ) : (
        <>
          <Table>
            <TableHead>
              <TableTh>Fecha</TableTh>
              <TableTh>Usuario</TableTh>
              <TableTh>Recurso</TableTh>
              <TableTh>Acción</TableTh>
              <TableTh>Cambios</TableTh>
            </TableHead>
            <TableBody>
              {isPending ? (
                <TableSkeletonRows rows={PAGE_SIZE} columns={5} />
              ) : auditLogs.length > 0 ? (
                auditLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableTd className="tabular-nums text-xs">
                      {dateFormatter.format(new Date(log.createdAt))}
                    </TableTd>
                    <TableTd>
                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="break-words">{log.actorName}</span>
                        <span className="break-all text-xs text-text-muted">{log.actorEmail}</span>
                        {log.actorId === null && (
                          <div><Badge tone="neutral">Cuenta eliminada</Badge></div>
                        )}
                      </div>
                    </TableTd>
                    <TableTd>
                      <div className="flex flex-col gap-1">
                        <span>{AUDIT_RESOURCE_LABELS[log.resourceType]}</span>
                        <span className="tabular-nums text-xs text-text-muted" title={log.resourceId}>
                          {log.resourceId.slice(0, 8)}
                        </span>
                      </div>
                    </TableTd>
                    <TableTd>
                      <Badge tone={AUDIT_ACTION_TONES[log.action]}>
                        {AUDIT_ACTION_LABELS[log.action]}
                      </Badge>
                    </TableTd>
                    <TableTd>
                      <div className="flex min-w-0 flex-col items-start gap-2 max-md:items-end">
                        <div className="flex flex-wrap gap-1 max-md:justify-end">
                          {log.changedFields.slice(0, 3).map((field) => (
                            <Badge key={field} tone="neutral">
                              <span className="max-w-40 truncate" title={getAuditFieldLabel(field)}>
                                {getAuditFieldLabel(field)}
                              </span>
                            </Badge>
                          ))}
                          {log.changedFields.length > 3 && (
                            <Badge tone="neutral">+{log.changedFields.length - 3}</Badge>
                          )}
                        </div>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedLog(log)}>
                          Ver detalle
                        </Button>
                      </div>
                    </TableTd>
                  </TableRow>
                ))
              ) : (
                <TableEmptyState
                  colSpan={5}
                  message={hasFilters
                    ? 'No se encontraron registros de auditoría con los filtros aplicados.'
                    : 'Aún no hay cambios registrados en el historial de auditoría.'}
                />
              )}
            </TableBody>
          </Table>

          {data?.meta && data.meta.total > 0 && (
            <Pagination meta={data.meta} onPageChange={setPage} />
          )}
        </>
      )}

      <Dialog
        open={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={selectedLog
          ? `${AUDIT_RESOURCE_LABELS[selectedLog.resourceType]} · ${AUDIT_ACTION_LABELS[selectedLog.action]}`
          : 'Detalle de auditoría'}
        className="max-w-4xl"
      >
        {selectedLog && (
          <div className="max-h-[60vh] overflow-auto rounded-lg border border-border">
            <table className="w-full table-fixed text-left text-sm">
              <thead className="bg-surface-muted text-text-muted">
                <tr>
                  <th scope="col" className="w-1/4 px-3 py-2 font-medium">Campo</th>
                  <th scope="col" className="px-3 py-2 font-medium">Antes</th>
                  <th scope="col" className="px-3 py-2 font-medium">Después</th>
                </tr>
              </thead>
              <tbody>
                {selectedLog.changedFields.map((field) => (
                  <tr key={field} className="border-t border-border align-top">
                    <th scope="row" className="break-words px-3 py-2 font-medium text-text">
                      {getAuditFieldLabel(field)}
                    </th>
                    <td className="px-3 py-2 text-text-muted">
                      <div className="max-h-64 overflow-auto whitespace-pre-wrap break-words">
                        {formatAuditValue(selectedLog.previousValues?.[field])}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-text">
                      <div className="max-h-64 overflow-auto whitespace-pre-wrap break-words">
                        {formatAuditValue(selectedLog.newValues?.[field])}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Dialog>
    </div>
  )
}
