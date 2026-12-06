import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { DataTable, DataTableRowActions } from '@/components/shared/data-table'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { discardProtocolDraftFiles } from '@/api/protocol-drafts'
import { formatInstant } from '@/lib/date-format'
import { protocolDraftProgress, removeProtocolDraft, type ProtocolDraftEntry, type ProtocolDraftList } from '@/features/protocolos/components/protocol-wizard-draft'
import { PROTOCOL_WIZARD_STEPS } from '@/features/protocolos/components/protocol-wizard-steps'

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
      <Link data-slot="protocol-draft-link" className="font-mono tabular-nums hover:underline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2" to={continuePath(draftId)}>{draft.values.expedientNumber.trim() || 'Sin número'}</Link> },
    { id: 'title', meta: { label: 'Título' }, cell: ({ row: { original: { draft } } }) => draft.values.title.trim() || 'Sin título' },
    { id: 'step', meta: { label: 'Paso' }, cell: ({ row: { original: { draft } } }) =>
      PROTOCOL_WIZARD_STEPS[protocolDraftProgress(draft.stepIndex, draft.maxStepReached).stepIndex].label },
    { id: 'savedAt', meta: { label: 'Guardado', mono: true }, cell: ({ row: { original: { draft } } }) => formatInstant(draft.savedAt, 'datetime') },
    { id: 'actions', meta: { label: 'Acciones' }, cell: ({ row: { original: { draftId } } }) => <DataTableRowActions label="Acciones del borrador" actions={[
      { label: 'Continuar', onSelect: () => navigate(continuePath(draftId)) },
      { label: 'Descartar', destructive: true, onSelect: () => requestDiscard(draftId) },
    ]} /> },
  ]
  return <div data-slot="protocol-drafts" className="flex min-w-0 flex-col gap-4">
    <Alert><AlertDescription>Los datos del borrador se guardan solo en este navegador; los archivos se guardan en el servidor hasta 30 días sin actividad.</AlertDescription></Alert>
    {result.status === 'unavailable' && <Alert className="bg-warning-soft text-warning-foreground">
      <AlertTitle>Almacenamiento no disponible</AlertTitle>
      <AlertDescription className="text-warning-foreground">
        No se pudieron leer los borradores. Intenta nuevamente cuando el almacenamiento esté disponible.
        <Button variant="ghost" onClick={refresh}>Reintentar</Button>
      </AlertDescription>
    </Alert>}
    {error && discardId === null && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    <DataTable title="Borradores" columns={columns} data={result.drafts} getRowId={({ draftId }) => draftId}
      loading={loading} empty={<div data-slot="protocol-drafts-empty" className="flex flex-col items-start gap-3 text-left">
        <p data-slot="protocol-drafts-empty-message" className="m-0">{result.status === 'unavailable' ? 'No se pueden consultar los borradores.' : 'Aún no tienes borradores.'}</p>
        <Button variant="ghost" onClick={() => navigate('/protocolos/nuevo')}>Crear un protocolo</Button>
      </div>} />
    {result.invalid.map(({ draftId }) => <Alert key={draftId} className="bg-warning-soft text-warning-foreground">
      <AlertTitle>Borrador dañado o incompatible</AlertTitle>
      <AlertDescription className="text-warning-foreground">
        Este borrador no se puede abrir. Puedes eliminarlo para liberar espacio.
        <Button variant="destructive" onClick={() => requestDiscard(draftId)}>Descartar</Button>
      </AlertDescription>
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
      }} description={<div data-slot="protocol-draft-discard-description" className="flex flex-col gap-3">
        Se eliminará este borrador de este navegador y sus archivos del servidor. Esta acción no se puede deshacer.
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      </div>} />}
  </div>
}
