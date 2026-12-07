import { useId } from 'react'
import { MultiCombobox } from '@/components/shared/MultiCombobox'
import { Stack } from '@hrl/core-ui'
import { REQUESTED_DOCUMENTS_MAX, requestIssues } from '@/features/protocolos/components/review-wizard-model'
import { RequestedDocumentsEditor } from './RequestedDocumentsEditor'
import { ReviewRequestCard } from './ReviewRequestCard'
import { ReviewRequestSummary } from './ReviewRequestSummary'
import type { ObservationType, RequestableDocument, ReviewDraftObservation } from '@/types/entities'

interface ReviewRequestsStepProps {
  observations: ReviewDraftObservation[]
  observationTypes: ObservationType[]
  documents: { id: string; label: string }[]
  suggestions: RequestableDocument[]
  showErrors: boolean
  onUpdate: (key: string, patch: Partial<Omit<ReviewDraftObservation, 'key'>>) => void
  onEditObservation: () => void
}

function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`
}

export function ReviewRequestsStep({ observations, observationTypes, documents, suggestions, showErrors,
  onUpdate, onEditObservation }: ReviewRequestsStepProps) {
  const id = useId()
  const observation = observations[0]
  if (!observation) return <p className="ex-review-note">Completa la observación para configurar sus solicitudes.</p>

  const typeName = observationTypes.find((type) => type.id === observation.typeId)?.name ?? 'Sin tipo'
  const issues = showErrors ? requestIssues(observation) : []
  const documentsCount = documents.filter((document) => observation.fileIds.includes(document.id)).length
  const requestedCount = observation.requestedDocuments.length
  const update = (patch: Partial<Omit<ReviewDraftObservation, 'key'>>) => onUpdate(observation.key, patch)

  return <Stack gap={4}>
    <p className="ex-review-note">Indica qué debe corregir o aportar el investigador. Es opcional: sin solicitudes la observación será solo informativa.</p>
    <div className="ex-review-requests__layout">
      <ReviewRequestSummary observation={observation} typeName={typeName} documents={documents}
        onEditObservation={onEditObservation} />
      <Stack gap={4} className="ex-review-requests__cards">
        <ReviewRequestCard icon="sh-refresh" title="Modificar documentos existentes"
          description="El investigador subirá una versión nueva de cada documento"
          checked={observation.modifyDocuments} onCheckedChange={(modifyDocuments) => update({ modifyDocuments })}
          summary={countLabel(documentsCount, 'documento elegido', 'documentos elegidos')}
          error={issues.includes('DOCUMENTS') ? 'Elige al menos un documento' : undefined}
          hasStoredContent={observation.fileIds.length > 0}>
          {documents.length === 0 ? <p className="ex-review-note">No hay documentos disponibles para modificar.</p> : <>
            {/* hrl-nativo: etiqueta asociada al id del MultiCombobox. */}
            <label className="ex-form-label" htmlFor={`${id}-files`}>Documentos a modificar</label>
            <MultiCombobox id={`${id}-files`} label="Documentos a modificar" options={documents} value={observation.fileIds} onChange={(fileIds) => update({ fileIds })} placeholder="Agregar documento..." aria-invalid={issues.includes('DOCUMENTS')} />
            <p className="ex-review-requests__count" aria-live="polite">{countLabel(documentsCount, 'documento elegido', 'documentos elegidos')}</p>
          </>}
        </ReviewRequestCard>
        <ReviewRequestCard icon="sh-plus" title="Agregar documentos nuevos"
          description="Nombra los documentos que el investigador debe subir"
          checked={observation.addDocuments} onCheckedChange={(addDocuments) => update({ addDocuments })}
          summary={countLabel(requestedCount, 'documento nuevo', 'documentos nuevos')}
          error={issues.includes('REQUESTED') ? 'Agrega al menos un documento' : undefined}
          hasStoredContent={requestedCount > 0}>
          <RequestedDocumentsEditor value={observation.requestedDocuments}
            onChange={(requestedDocuments) => update({ requestedDocuments })}
            suggestions={suggestions} showError={issues.includes('REQUESTED')} />
          <p aria-live="polite" aria-atomic="true" className="ex-review-requests__limit">
            {requestedCount} de {REQUESTED_DOCUMENTS_MAX}
          </p>
        </ReviewRequestCard>
      </Stack>
    </div>
  </Stack>
}
