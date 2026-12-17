import { useEffect, useId } from 'react'
import { MultiCombobox } from '@/components/shared/MultiCombobox'
import { Stack } from '@hrl/core-ui'
import { PROTOCOL_DOCUMENTS_MAX, REQUESTED_DOCUMENTS_MAX, requestIssues, requestedDocumentsCapacity, requestedDocumentsCapacityMessage } from '@/features/protocolos/components/review-wizard-model'
import type { RepeatableDocument } from '@/features/protocolos/components/document-repeat'
import { RequestedDocumentsEditor } from './RequestedDocumentsEditor'
import { ReviewRequestCard } from './ReviewRequestCard'
import type { RequestableDocument, ReviewDraftObservation } from '@/types/entities'

interface ReviewRequestsStepProps {
  observations: ReviewDraftObservation[]
  documents: { id: string; label: string }[]
  suggestions: RequestableDocument[]
  showErrors: boolean
  existing: readonly RepeatableDocument[]
  pendingNames: readonly string[]
  onUpdate: (key: string, patch: Partial<Omit<ReviewDraftObservation, 'key'>>) => void
}

function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`
}

export function ReviewRequestsStep({ observations, documents, suggestions, showErrors, existing, pendingNames,
  onUpdate }: ReviewRequestsStepProps) {
  const id = useId()
  const observation = observations[0]
  const canModifyDocuments = documents.length > 0

  useEffect(() => {
    if (!observation || canModifyDocuments || !observation.modifyDocuments) return
    onUpdate(observation.key, { modifyDocuments: false, fileIds: [] })
  }, [canModifyDocuments, observation, onUpdate])

  if (!observation) return <p className="ex-review-note">Completa la observación para configurar sus solicitudes.</p>

  const issues = requestIssues(observation)
  const documentsCount = documents.filter((document) => observation.fileIds.includes(document.id)).length
  const requestedCount = observation.requestedDocuments.length
  const availableNew = Math.max(0, PROTOCOL_DOCUMENTS_MAX - existing.length - pendingNames.length)
  const capacity = requestedDocumentsCapacity({ existing: existing.length, pending: pendingNames.length, requested: requestedCount })
  const capacityExceeds = capacity.exceeds || requestedCount > availableNew
  const docsError = showErrors && issues.includes('DOCUMENTS')
  const requestedEmpty = showErrors && issues.includes('REQUESTED')
  const requestedError = requestedEmpty ? 'Agrega al menos un documento' : undefined
  const update = (patch: Partial<Omit<ReviewDraftObservation, 'key'>>) => onUpdate(observation.key, patch)

  return <Stack gap={4}>
    <p className="ex-review-note">Indica qué debe corregir o aportar el investigador. Es opcional: sin solicitudes la observación será solo informativa.</p>
    <Stack gap={4} className="ex-review-requests__cards">
      {canModifyDocuments && (
        <ReviewRequestCard icon="sh-refresh" title="Modificar documentos existentes"
          description="El investigador subirá una versión nueva de cada documento"
          checked={observation.modifyDocuments} onCheckedChange={(modifyDocuments) => update({ modifyDocuments })}
          summary={countLabel(documentsCount, 'documento elegido', 'documentos elegidos')}
          error={docsError ? 'Elige al menos un documento' : undefined}
          hasStoredContent={observation.fileIds.length > 0}>
          <label className="ex-form-label" htmlFor={`${id}-files`}>
            Documentos a modificar<span data-slot="form-required" aria-hidden="true" className="ex-form-required"> *</span>
          </label>
          <MultiCombobox id={`${id}-files`} label="Documentos a modificar" options={documents} value={observation.fileIds} onChange={(fileIds) => update({ fileIds })} placeholder="Agregar documento..." aria-invalid={docsError} aria-required="true" />
          <p className="ex-review-requests__count" aria-live="polite">{countLabel(documentsCount, 'documento elegido', 'documentos elegidos')}</p>
        </ReviewRequestCard>
      )}
      <ReviewRequestCard icon="sh-plus" title="Agregar documentos nuevos"
        description="Nombra los documentos que el investigador debe subir"
        checked={observation.addDocuments} onCheckedChange={(addDocuments) => update({ addDocuments })}
        summary={countLabel(requestedCount, 'documento nuevo', 'documentos nuevos')}
        error={requestedError}
        hasStoredContent={requestedCount > 0}>
        <label className="ex-form-label" htmlFor={`${id}-requested`}>
          Documentos a agregar<span data-slot="form-required" aria-hidden="true" className="ex-form-required"> *</span>
        </label>
        <RequestedDocumentsEditor id={`${id}-requested`} value={observation.requestedDocuments}
          onChange={(requestedDocuments) => update({ requestedDocuments })}
          disabled={availableNew === 0}
          maxItems={availableNew || REQUESTED_DOCUMENTS_MAX}
          suggestions={suggestions} showError={requestedEmpty} existing={existing} pendingNames={pendingNames} required />
        <p aria-live="polite" aria-atomic="true" className="ex-review-requests__limit">
          {countLabel(requestedCount, 'documento nuevo', 'documentos nuevos')} · {requestedCount} de {REQUESTED_DOCUMENTS_MAX}
        </p>
        <p role={capacityExceeds ? 'alert' : 'status'} aria-live="polite"
          className={capacityExceeds ? 'ex-review-error' : 'ex-review-note'}>
          {capacityExceeds
            ? `No puedes superar ${PROTOCOL_DOCUMENTS_MAX} adjuntos. ${requestedDocumentsCapacityMessage(capacity)}`
            : requestedDocumentsCapacityMessage(capacity)}
        </p>
      </ReviewRequestCard>
    </Stack>
  </Stack>
}
