import { useState } from 'react'
import { formatInstant } from '../../lib/date-format.ts'
import type { ColumnDef } from '@tanstack/react-table'
import { Alert, Button, CompactSelect, Stack } from '@hrl/core-ui'
import { DataTable, DataTableToolbar } from '@/components/shared/data-table'
import { DatePicker } from '@/components/shared/date-picker'
import { FormDialog } from '@/components/shared/FormDialog'
import { StatusBadge } from '@/components/shared/status-badge'
import { useAuditLogsList } from '@/hooks/useAuditLogs'
import { sortByLabel } from '@/lib/sort'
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
      <span data-slot="audit-date" className="ex-admin__mono ex-admin__small">{formatInstant(log.createdAt, 'datetime')}</span>
    ) },
    { accessorKey: 'actorName', meta: { label: 'Usuario' }, cell: ({ row: { original: log } }) => (
      <Stack gap={1} align="start" data-slot="audit-actor">
        <span data-slot="audit-actor-name" className="ex-admin__wrap">{log.actorName}</span>
        <span data-slot="audit-actor-email" className="ex-admin__muted ex-admin__wrap">{log.actorEmail}</span>
        {log.actorId === null && <StatusBadge tone="neutral">Cuenta eliminada</StatusBadge>}
      </Stack>
    ) },
    { accessorKey: 'resourceType', meta: { label: 'Recurso' }, cell: ({ row: { original: log } }) => (
      <Stack gap={1} data-slot="audit-resource">
        <span>{AUDIT_RESOURCE_LABELS[log.resourceType]}</span>
        <span data-slot="audit-resource-id" className="ex-admin__mono ex-admin__muted" title={log.resourceId}>{log.resourceId.slice(0, 8)}</span>
      </Stack>
    ) },
    { accessorKey: 'action', meta: { label: 'Acción' }, cell: ({ row: { original: log } }) => (
      <StatusBadge tone={AUDIT_ACTION_TONES[log.action]}>{AUDIT_ACTION_LABELS[log.action]}</StatusBadge>
    ) },
    { accessorKey: 'changedFields', meta: { label: 'Cambios' }, cell: ({ row: { original: log } }) => (
      <Stack gap={2} align="start" data-slot="audit-changes">
        <Stack direction="row" wrap gap={1} data-slot="audit-changed-fields">
          {log.changedFields.slice(0, 3).map((field) => (
            <StatusBadge key={field} tone="neutral">
              <span data-slot="audit-field-label" className="ex-admin__audit-field" title={getAuditFieldLabel(field)}>{getAuditFieldLabel(field)}</span>
            </StatusBadge>
          ))}
          {log.changedFields.length > 3 && <StatusBadge tone="neutral" className="ex-admin__mono">{`+${log.changedFields.length - 3}`}</StatusBadge>}
        </Stack>
        <Button data-slot="button" type="button" tone="plain" size="sm" onClick={() => setSelectedLog(log)}>Ver detalle</Button>
      </Stack>
    ) },
  ]

  const detailColumns: ColumnDef<string>[] = [
    { id: 'field', meta: { label: 'Campo' }, cell: ({ row: { original: field } }) => (
      <span data-slot="audit-detail-field" className="ex-admin__wrap">{getAuditFieldLabel(field)}</span>
    ) },
    { id: 'previous', meta: { label: 'Antes' }, cell: ({ row: { original: field } }) => (
      <div data-slot="audit-previous-value" className="ex-admin__audit-value ex-admin__muted">{formatAuditValue(selectedLog?.previousValues?.[field], field)}</div>
    ) },
    { id: 'next', meta: { label: 'Después' }, cell: ({ row: { original: field } }) => (
      <div data-slot="audit-next-value" className="ex-admin__audit-value">{formatAuditValue(selectedLog?.newValues?.[field], field)}</div>
    ) },
  ]

  return (
    <Stack gap={4} data-slot="audit-list" className="ex-admin__page ex-admin__audit">
      <DataTableToolbar>
        <CompactSelect aria-label="Filtrar por tipo de recurso" width="100%" value={resourceType || 'all'} onChange={({ target: { value } }) => {
          setResourceType(value === 'all' ? '' : value as AuditResourceType)
          setPage(1)
        }} options={[{ value: 'all', label: 'Todos los recursos' }, ...sortByLabel(FILTERABLE_AUDIT_RESOURCES.map((resource) => ({ value: resource, label: AUDIT_RESOURCE_LABELS[resource] })))]} />
        <CompactSelect aria-label="Filtrar por acción" width="100%" value={action || 'all'} onChange={({ target: { value } }) => {
          setAction(value === 'all' ? '' : value as AuditAction)
          setPage(1)
        }} options={[{ value: 'all', label: 'Todas las acciones' }, ...sortByLabel(FILTERABLE_AUDIT_ACTIONS.map((auditAction) => ({ value: auditAction, label: AUDIT_ACTION_LABELS[auditAction] })))]} />
        <Stack direction="row" wrap align="end" gap={2} data-slot="audit-date-filters" className="ex-admin__audit-dates">
          <Stack gap={2} data-slot="audit-date-from" className="ex-admin__audit-date-filter">
            <label htmlFor="audit-date-from" className="ex-form-label">Desde</label>
            <DatePicker id="audit-date-from" value={from} onChange={(value) => {
              setDateRange(to && value > to ? { from: to, to: value } : { from: value, to })
              setPage(1)
            }} />
          </Stack>
          <Stack gap={2} data-slot="audit-date-to" className="ex-admin__audit-date-filter">
            <label htmlFor="audit-date-to" className="ex-form-label">Hasta</label>
            <DatePicker id="audit-date-to" value={to} onChange={(value) => {
              setDateRange(from && value && value < from ? { from: value, to: from } : { from, to: value })
              setPage(1)
            }} />
          </Stack>
        </Stack>
      </DataTableToolbar>

      {isError ? (
        <Alert tone="error">No se pudo cargar el historial de auditoría. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : (
        <DataTable title="Historial" columns={columns} data={auditLogs} getRowId={(log) => log.id}
          loading={isPending} loadingRows={PAGE_SIZE}
          empty={
            <div data-slot="audit-list-empty" className="ex-admin__empty">
              <strong data-slot="audit-list-empty-title" className="ex-admin__empty-title">{hasFilters
                ? 'No se encontraron registros de auditoría con los filtros aplicados.'
                : 'Aún no hay cambios registrados en el historial de auditoría.'}</strong>
            </div>
          }
          pagination={data?.meta && { meta: data.meta, onPageChange: setPage }} />
      )}

      {selectedLog && (
        <FormDialog onClose={() => setSelectedLog(null)} variant="sheet" size="xl"
          title={`${AUDIT_RESOURCE_LABELS[selectedLog.resourceType]} · ${AUDIT_ACTION_LABELS[selectedLog.action]}`}>
          <div data-slot="audit-detail" className="ex-admin__audit-detail">
            <DataTable title="Cambios" columns={detailColumns} data={selectedLog.changedFields} getRowId={(field) => field} />
          </div>
        </FormDialog>
      )}
    </Stack>
  )
}
