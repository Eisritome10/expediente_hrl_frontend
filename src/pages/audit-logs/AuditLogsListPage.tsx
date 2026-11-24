import { useState } from 'react'
import { Alert, Badge, Button, Dialog, EmptyState, FilterBar, Icon, Input, Stack, type BadgeTone, type Column } from '@hrl/core-ui'
import { SharedDialogBody } from '@/components/shared/ConfirmDialog'
import { ListTableCard } from '@/components/shared/ListTableCard'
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
const ACTION_TONES: Record<(typeof AUDIT_ACTION_TONES)[AuditAction], BadgeTone> = { success: 'ok', info: 'info', danger: 'crit' }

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

  const columns: Column<AuditLog>[] = [
    { key: 'createdAt', label: 'Fecha', render: (log) => (
      <span className="ex-audit-date">{dateFormatter.format(new Date(log.createdAt))}</span>
    ) },
    { key: 'actorName', label: 'Usuario', render: (log) => (
      <Stack gap={1} align="start">
        <span className="ex-audit-text">{log.actorName}</span>
        <span className="ex-audit-muted">{log.actorEmail}</span>
        {log.actorId === null && <Badge tone="none" label="Cuenta eliminada" />}
      </Stack>
    ) },
    { key: 'resourceType', label: 'Recurso', render: (log) => (
      <Stack gap={1}>
        <span>{AUDIT_RESOURCE_LABELS[log.resourceType]}</span>
        <span className="ex-audit-resource-id" title={log.resourceId}>{log.resourceId.slice(0, 8)}</span>
      </Stack>
    ) },
    { key: 'action', label: 'Acción', render: (log) => (
      <Badge tone={ACTION_TONES[AUDIT_ACTION_TONES[log.action]]} label={AUDIT_ACTION_LABELS[log.action]} />
    ) },
    { key: 'changedFields', label: 'Cambios', render: (log) => (
      <Stack gap={2} align="start">
        <Stack direction="row" wrap gap={1}>
          {log.changedFields.slice(0, 3).map((field) => (
            <Badge key={field} tone="none" label={
              <span className="ex-audit-field-label" title={getAuditFieldLabel(field)}>{getAuditFieldLabel(field)}</span>
            } />
          ))}
          {log.changedFields.length > 3 && <Badge tone="none" label={`+${log.changedFields.length - 3}`} />}
        </Stack>
        <Button type="button" tone="ghost" size="sm" onClick={() => setSelectedLog(log)}>Ver detalle</Button>
      </Stack>
    ) },
  ]

  const detailColumns: Column<string>[] = [
    { key: 'field', label: 'Campo', width: '25%', render: (field) => (
      <span className="ex-audit-text">{getAuditFieldLabel(field)}</span>
    ) },
    { key: 'previous', label: 'Antes', render: (field) => (
      <div className="ex-audit-value ex-audit-muted">{formatAuditValue(selectedLog?.previousValues?.[field])}</div>
    ) },
    { key: 'next', label: 'Después', render: (field) => (
      <div className="ex-audit-value">{formatAuditValue(selectedLog?.newValues?.[field])}</div>
    ) },
  ]

  return (
    <Stack gap={5}>
      <FilterBar>
        <Stack direction="row" align="center" gap={2}>
          {/* // GAP-ICON: FunnelIcon -> sh-search */}
          <Icon name="sh-search" size={16} className="ex-institution-filter-icon" />
          <Input kind="select" label="Filtrar por tipo de recurso" labelHidden value={resourceType}
            onChange={(event) => {
              setResourceType(event.target.value as AuditResourceType | '')
              setPage(1)
            }}
            options={[{ value: '', label: 'Todos los recursos' }, ...FILTERABLE_AUDIT_RESOURCES.map((resource) => ({
              value: resource, label: AUDIT_RESOURCE_LABELS[resource],
            }))]} />
        </Stack>
        <Input kind="select" label="Filtrar por acción" labelHidden value={action}
          onChange={(event) => {
            setAction(event.target.value as AuditAction | '')
            setPage(1)
          }}
          options={[{ value: '', label: 'Todas las acciones' }, ...FILTERABLE_AUDIT_ACTIONS.map((auditAction) => ({
            value: auditAction, label: AUDIT_ACTION_LABELS[auditAction],
          }))]} />
        <Stack direction="row" align="end" gap={2} wrap>
          {/* // GAP-ICON: CalendarIcon -> sh-calendar */}
          <Icon name="sh-calendar" size={16} className="ex-dashboard-range-icon" />
          <Input kind="date" label="Desde" value={from} onChange={(event) => {
            const value = event.target.value
            setDateRange(to && value > to ? { from: to, to: value } : { from: value, to })
            setPage(1)
          }} />
          <Input kind="date" label="Hasta" value={to} onChange={(event) => {
            const value = event.target.value
            setDateRange(from && value && value < from ? { from: value, to: from } : { from, to: value })
            setPage(1)
          }} />
        </Stack>
      </FilterBar>

      {isError ? (
        <Alert tone="error">No se pudo cargar el historial de auditoría. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : (
        <ListTableCard title="Historial" columns={columns} rows={auditLogs} rowKey={(log) => log.id}
          loading={isPending} loadingRows={PAGE_SIZE}
          empty={<EmptyState title={hasFilters
            ? 'No se encontraron registros de auditoría con los filtros aplicados.'
            : 'Aún no hay cambios registrados en el historial de auditoría.'} />}
          pagination={data?.meta && { meta: data.meta, onPageChange: setPage }} />
      )}

      {selectedLog && (
        <Dialog onClose={() => setSelectedLog(null)}
          title={`${AUDIT_RESOURCE_LABELS[selectedLog.resourceType]} · ${AUDIT_ACTION_LABELS[selectedLog.action]}`}
          maxWidth="calc(var(--space-6) * 36)">
          <SharedDialogBody onClose={() => setSelectedLog(null)}>
            <div className="ex-audit-detail">
              <ListTableCard title="Cambios" columns={detailColumns} rows={selectedLog.changedFields} rowKey={(field) => field} />
            </div>
          </SharedDialogBody>
        </Dialog>
      )}
    </Stack>
  )
}
