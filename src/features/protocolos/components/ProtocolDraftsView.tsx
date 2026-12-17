import { Alert as KitAlert, Button, Stack } from '@hrl/core-ui'
import { useState, type ComponentProps } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { DataTable, DataTableRowActions } from '@/components/shared/data-table'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { discardProtocolDraftFiles } from '@/api/protocol-drafts'
import { formatInstant } from '@/lib/date-format'
import { protocolDraftProgress, removeProtocolDraft, type ProtocolDraftEntry, type ProtocolDraftList } from '@/features/protocolos/components/protocol-wizard-draft'
import { PROTOCOL_WIZARD_STEPS } from '@/features/protocolos/components/protocol-wizard-steps'

// El kit no reenvía role; conserva el anuncio original sin regiones anidadas.
function Alert(props: ComponentProps<typeof KitAlert>) {
  return <div className="ex-protocolo-alert" ref={(element) => {
    element?.querySelector('[role]')?.setAttribute('role', 'alert')
  }}><KitAlert {...props} /></div>
}

export function ProtocolDraftsView({ userId, result, loading, refresh }: {
  userId: string
  result: ProtocolDraftList
  loading: boolean
  refresh: () => void
}) {
  const navigate = useNavigate()
  const [discardId, setDiscardId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const continuePath = (id: string) => `/protocolos/nuevo?borrador=${encodeURIComponent(id)}`
  const requestDiscard = (id: string) => { setError(null); setDiscardId(id) }
  const columns: ColumnDef<ProtocolDraftEntry>[] = [
    { id: 'expedientNumber', meta: { label: 'N° de expediente', mono: true }, cell: ({ row: { original: { draftId, draft } } }) =>
      <Link data-slot="protocol-draft-link" className="ex-protocolo-link" to={continuePath(draftId)}>{draft.values.expedientNumber.trim() || 'Sin número'}</Link> },
    { id: 'title', meta: { label: 'Título' }, cell: ({ row: { original: { draft } } }) => draft.values.title.trim() || 'Sin título' },
    { id: 'step', meta: { label: 'Paso' }, cell: ({ row: { original: { draft } } }) =>
      PROTOCOL_WIZARD_STEPS[protocolDraftProgress(draft.stepIndex, draft.maxStepReached).stepIndex].label },
    { id: 'savedAt', meta: { label: 'Guardado', mono: true }, cell: ({ row: { original: { draft } } }) => formatInstant(draft.savedAt, 'datetime') },
    { id: 'actions', meta: { label: 'Acciones' }, cell: ({ row: { original: { draftId, draft } } }) => <DataTableRowActions
      label={`Acciones de ${draft.values.expedientNumber.trim() || draft.values.title.trim() || 'borrador'}`} actions={[
      { label: 'Continuar', onSelect: () => navigate(continuePath(draftId)) },
      { label: 'Descartar', destructive: true, onSelect: () => requestDiscard(draftId) },
    ]} /> },
  ]
  return <Stack gap={4} data-slot="protocol-drafts" className="ex-protocolo-drafts">
    <Alert>Los datos del borrador se guardan solo en este navegador; los archivos se guardan en el servidor hasta 30 días sin actividad.</Alert>
    {result.status === 'unavailable' && <Alert tone="warning" title="Almacenamiento no disponible" action={<Button type="button" className="ex-protocolo-button" tone="plain" onClick={refresh}>Reintentar</Button>}>
        No se pudieron leer los borradores. Intenta nuevamente cuando el almacenamiento esté disponible.
    </Alert>}
    {error && discardId === null && <Alert tone="error">{error}</Alert>}
    <DataTable title="Borradores" columns={columns} data={result.drafts} getRowId={({ draftId }) => draftId}
      loading={loading} empty={<EmptyState data-slot="protocol-drafts-empty"
        title={result.status === 'unavailable' ? 'No se pueden consultar los borradores.' : 'Aún no tienes borradores.'}
        action={<Button type="button" className="ex-protocolo-button" tone="plain" onClick={() => navigate('/protocolos/nuevo')}>Crear un protocolo</Button>} />} />
    {result.invalid.map(({ draftId }) => <Alert key={draftId} tone="warning" title="Borrador dañado o incompatible" action={<Button type="button" className="ex-protocolo-button" tone="danger" onClick={() => requestDiscard(draftId)}>Descartar</Button>}>
        Este borrador no se puede abrir. Puedes eliminarlo para liberar espacio.
    </Alert>)}
    {discardId !== null && <ConfirmDialog open title="Descartar borrador" confirmLabel="Descartar" cancelTone="danger"
      onClose={() => setDiscardId(null)} onConfirm={() => {
        const id = discardId
        if (removeProtocolDraft(userId, id)) {
          void discardProtocolDraftFiles(id).catch(() => undefined)
          setDiscardId(null)
          setError(null)
          refresh()
        } else setError('No se pudo eliminar el borrador. Intenta nuevamente.')
      }} description={<Stack gap={3} data-slot="protocol-draft-discard-description" className="ex-protocolo-discard-description">
        Se eliminará este borrador de este navegador y sus archivos del servidor. Esta acción no se puede deshacer.
        {error && <Alert tone="error">{error}</Alert>}
      </Stack>} />}
  </Stack>
}
