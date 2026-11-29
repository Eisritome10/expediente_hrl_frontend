import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Button, EmptyState, Stack, type Column } from '@hrl/core-ui'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ListTableCard } from '@/components/shared/ListTableCard'
import { protocolDraftProgress, removeProtocolDraft, type ProtocolDraftEntry, type ProtocolDraftList } from './protocol-wizard-draft'
import { PROTOCOL_WIZARD_STEPS } from './protocol-wizard-steps'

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
  const columns: Column<ProtocolDraftEntry>[] = [
    { key: 'expedientNumber', label: 'N° de expediente', render: ({ draftId, draft }) =>
      <Link className="ex-protocol-list-link" to={continuePath(draftId)}>{draft.values.expedientNumber.trim() || 'Sin número'}</Link> },
    { key: 'title', label: 'Título', render: ({ draft }) => draft.values.title.trim() || 'Sin título' },
    { key: 'step', label: 'Paso', render: ({ draft }) =>
      PROTOCOL_WIZARD_STEPS[protocolDraftProgress(draft.stepIndex, draft.maxStepReached).stepIndex].label },
    { key: 'savedAt', label: 'Guardado', render: ({ draft }) => new Date(draft.savedAt).toLocaleString('es-PE') },
    { key: 'actions', label: 'Acciones', render: ({ draftId }) => <Stack direction="row" gap={2} wrap>
      <Button tone="ghost" onClick={() => navigate(continuePath(draftId))}>Continuar</Button>
      <Button tone="danger" onClick={() => requestDiscard(draftId)}>Descartar</Button>
    </Stack> },
  ]
  return <Stack gap={4}>
    <Alert tone="info">Los borradores se guardan solo en este navegador.</Alert>
    {result.status === 'unavailable' && <Alert tone="warning" title="Almacenamiento no disponible"
      action={<Button tone="ghost" onClick={refresh}>Reintentar</Button>}>
      No se pudieron leer los borradores. Intenta nuevamente cuando el almacenamiento esté disponible.
    </Alert>}
    {error && discardId === null && <Alert tone="error">{error}</Alert>}
    <ListTableCard title="Borradores" columns={columns} rows={result.drafts} rowKey={({ draftId }) => draftId}
      loading={loading} empty={<EmptyState title={result.status === 'unavailable' ? 'No se pueden consultar los borradores.' : 'Aún no tienes borradores.'}>
        <Button tone="ghost" onClick={() => navigate('/protocolos/nuevo')}>Crear un protocolo</Button>
      </EmptyState>} />
    {result.invalid.map(({ draftId }) => <Alert key={draftId} tone="warning" title="Borrador dañado o incompatible"
      action={<Button tone="danger" onClick={() => requestDiscard(draftId)}>Descartar</Button>}>
      Este borrador no se puede abrir. Puedes eliminarlo para liberar espacio.
    </Alert>)}
    {discardId !== null && <ConfirmDialog open title="Descartar borrador" confirmLabel="Descartar" cancelTone="danger"
      onClose={() => setDiscardId(null)} onConfirm={() => {
        if (removeProtocolDraft(userId, discardId)) {
          setDiscardId(null)
          setError(null)
          refresh()
        } else setError('No se pudo eliminar el borrador. Intenta nuevamente.')
      }} description={<Stack gap={3}>
        Se eliminará solo este borrador de este navegador. Esta acción no se puede deshacer.
        {error && <Alert tone="error">{error}</Alert>}
      </Stack>} />}
  </Stack>
}
