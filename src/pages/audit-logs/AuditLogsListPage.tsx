import { useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DataTable, DataTableToolbar } from '@/components/shared/data-table'
import { DatePicker } from '@/components/shared/date-picker'
import { FormDialog } from '@/components/shared/FormDialog'
import { StatusBadge } from '@/components/shared/status-badge'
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
  const [dateRange, setDateRange] = useState({ from: '', to: '' })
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

  const columns: ColumnDef<AuditLog>[] = [
    { accessorKey: 'createdAt', meta: { label: 'Fecha' }, cell: ({ row: { original: log } }) => (
      <span data-slot="audit-date" className="font-mono text-xs tabular-nums">{dateFormatter.format(new Date(log.createdAt))}</span>
    ) },
    { accessorKey: 'actorName', meta: { label: 'Usuario' }, cell: ({ row: { original: log } }) => (
      <div data-slot="audit-actor" className="flex flex-col items-start gap-1">
        <span data-slot="audit-actor-name" className="[overflow-wrap:anywhere]">{log.actorName}</span>
        <span data-slot="audit-actor-email" className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{log.actorEmail}</span>
        {log.actorId === null && <StatusBadge tone="neutral">Cuenta eliminada</StatusBadge>}
      </div>
    ) },
    { accessorKey: 'resourceType', meta: { label: 'Recurso' }, cell: ({ row: { original: log } }) => (
      <div data-slot="audit-resource" className="flex flex-col gap-1">
        <span>{AUDIT_RESOURCE_LABELS[log.resourceType]}</span>
        <span data-slot="audit-resource-id" className="font-mono text-xs tabular-nums text-muted-foreground" title={log.resourceId}>{log.resourceId.slice(0, 8)}</span>
      </div>
    ) },
    { accessorKey: 'action', meta: { label: 'Acción' }, cell: ({ row: { original: log } }) => (
      <StatusBadge tone={AUDIT_ACTION_TONES[log.action]}>{AUDIT_ACTION_LABELS[log.action]}</StatusBadge>
    ) },
    { accessorKey: 'changedFields', meta: { label: 'Cambios' }, cell: ({ row: { original: log } }) => (
      <div data-slot="audit-changes" className="flex flex-col items-start gap-2">
        <div data-slot="audit-changed-fields" className="flex flex-wrap gap-1">
          {log.changedFields.slice(0, 3).map((field) => (
            <StatusBadge key={field} tone="neutral">
              <span data-slot="audit-field-label" className="max-w-[160px] truncate" title={getAuditFieldLabel(field)}>{getAuditFieldLabel(field)}</span>
            </StatusBadge>
          ))}
          {log.changedFields.length > 3 && <StatusBadge tone="neutral" className="font-mono tabular-nums">{`+${log.changedFields.length - 3}`}</StatusBadge>}
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedLog(log)}>Ver detalle</Button>
      </div>
    ) },
  ]

  const detailColumns: ColumnDef<string>[] = [
    { id: 'field', meta: { label: 'Campo', className: 'w-1/4' }, cell: ({ row: { original: field } }) => (
      <span data-slot="audit-detail-field" className="[overflow-wrap:anywhere]">{getAuditFieldLabel(field)}</span>
    ) },
    { id: 'previous', meta: { label: 'Antes' }, cell: ({ row: { original: field } }) => (
      <div data-slot="audit-previous-value" className="max-h-64 overflow-auto whitespace-pre-wrap text-xs text-muted-foreground [overflow-wrap:anywhere]">{formatAuditValue(selectedLog?.previousValues?.[field], field)}</div>
    ) },
    { id: 'next', meta: { label: 'Después' }, cell: ({ row: { original: field } }) => (
      <div data-slot="audit-next-value" className="max-h-64 overflow-auto whitespace-pre-wrap [overflow-wrap:anywhere]">{formatAuditValue(selectedLog?.newValues?.[field], field)}</div>
    ) },
  ]

  return (
    <div data-slot="audit-list" className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-4">
      <DataTableToolbar>
        <Select value={resourceType || 'all'} onValueChange={(value) => {
          setResourceType(value === 'all' ? '' : value as AuditResourceType)
          setPage(1)
        }}>
          <SelectTrigger aria-label="Filtrar por tipo de recurso" className="w-full sm:w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los recursos</SelectItem>
            {FILTERABLE_AUDIT_RESOURCES.map((resource) => (
              <SelectItem key={resource} value={resource}>{AUDIT_RESOURCE_LABELS[resource]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={action || 'all'} onValueChange={(value) => {
          setAction(value === 'all' ? '' : value as AuditAction)
          setPage(1)
        }}>
          <SelectTrigger aria-label="Filtrar por acción" className="w-full sm:w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las acciones</SelectItem>
            {FILTERABLE_AUDIT_ACTIONS.map((auditAction) => (
              <SelectItem key={auditAction} value={auditAction}>{AUDIT_ACTION_LABELS[auditAction]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div data-slot="audit-date-filters" className="flex w-full flex-wrap items-end gap-2 sm:w-auto">
          <div data-slot="audit-date-from" className="grid min-w-0 flex-1 gap-1.5 sm:w-44">
            <Label htmlFor="audit-date-from">Desde</Label>
            <DatePicker id="audit-date-from" value={from} onChange={(value) => {
              setDateRange(to && value > to ? { from: to, to: value } : { from: value, to })
              setPage(1)
            }} />
          </div>
          <div data-slot="audit-date-to" className="grid min-w-0 flex-1 gap-1.5 sm:w-44">
            <Label htmlFor="audit-date-to">Hasta</Label>
            <DatePicker id="audit-date-to" value={to} onChange={(value) => {
              setDateRange(from && value && value < from ? { from: value, to: from } : { from, to: value })
              setPage(1)
            }} />
          </div>
        </div>
      </DataTableToolbar>

      {isError ? (
        <Alert variant="destructive"><AlertDescription>No se pudo cargar el historial de auditoría. Verifica tu conexión e intenta nuevamente.</AlertDescription></Alert>
      ) : (
        <DataTable title="Historial" columns={columns} data={auditLogs} getRowId={(log) => log.id}
          loading={isPending} loadingRows={PAGE_SIZE}
          empty={
            <div data-slot="audit-list-empty" className="text-left">
              <strong data-slot="audit-list-empty-title" className="text-sm font-semibold">{hasFilters
                ? 'No se encontraron registros de auditoría con los filtros aplicados.'
                : 'Aún no hay cambios registrados en el historial de auditoría.'}</strong>
            </div>
          }
          pagination={data?.meta && { meta: data.meta, onPageChange: setPage }} />
      )}

      {selectedLog && (
        <FormDialog onClose={() => setSelectedLog(null)} variant="sheet" size="xl"
          title={`${AUDIT_RESOURCE_LABELS[selectedLog.resourceType]} · ${AUDIT_ACTION_LABELS[selectedLog.action]}`}>
          <div data-slot="audit-detail" className="max-h-96 overflow-auto [&_table]:table-fixed [&_td]:align-top">
            <DataTable title="Cambios" columns={detailColumns} data={selectedLog.changedFields} getRowId={(field) => field} />
          </div>
        </FormDialog>
      )}
    </div>
  )
}
