import { useId } from 'react'
import { FilePlus, RefreshCw, SlidersHorizontal } from 'lucide-react'
import { MultiCombobox } from '@/components/shared/MultiCombobox'
import { Label } from '@/components/ui/label'
import { EditableFieldsSelect } from '@/features/protocolos/components/EditableFieldsSelect'
import { unionEditableFields } from '@/features/protocolos/components/protocol-editable-fields'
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
  if (!observation) return <p className="m-0 text-sm text-muted-foreground">Completa la observación para configurar sus solicitudes.</p>

  const typeName = observationTypes.find((type) => type.id === observation.typeId)?.name ?? 'Sin tipo'
  const issues = showErrors ? requestIssues(observation) : []
  const documentsCount = documents.filter((document) => observation.fileIds.includes(document.id)).length
  const requestedCount = observation.requestedDocuments.length
  const fieldsCount = unionEditableFields([observation.editableFields]).length
  const update = (patch: Partial<Omit<ReviewDraftObservation, 'key'>>) => onUpdate(observation.key, patch)

  return <div className="grid min-w-0 gap-4">
    <p className="m-0 text-sm text-muted-foreground">Indica qué debe corregir o aportar el investigador. Es opcional: sin solicitudes la observación será solo informativa.</p>
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <ReviewRequestSummary observation={observation} typeName={typeName} documents={documents}
        onEditObservation={onEditObservation} />
      <div className="grid min-w-0 gap-4 lg:col-start-1 lg:row-start-1">
        <ReviewRequestCard icon={RefreshCw} title="Modificar documentos existentes"
          description="El investigador subirá una versión nueva de cada documento"
          checked={observation.modifyDocuments} onCheckedChange={(modifyDocuments) => update({ modifyDocuments })}
          summary={countLabel(documentsCount, 'documento elegido', 'documentos elegidos')}
          error={issues.includes('DOCUMENTS') ? 'Elige al menos un documento' : undefined}
          hasStoredContent={observation.fileIds.length > 0}>
          {documents.length === 0 ? <p className="text-sm text-muted-foreground">No hay documentos disponibles para modificar.</p> : <>
            <Label htmlFor={`${id}-files`}>Documentos a modificar</Label>
            <MultiCombobox id={`${id}-files`} label="Documentos a modificar" options={documents} value={observation.fileIds} onChange={(fileIds) => update({ fileIds })} placeholder="Agregar documento..." aria-invalid={issues.includes('DOCUMENTS')} />
            <p className="m-0 text-xs text-muted-foreground" aria-live="polite">{countLabel(documentsCount, 'documento elegido', 'documentos elegidos')}</p>
          </>}
        </ReviewRequestCard>
        <ReviewRequestCard icon={FilePlus} title="Agregar documentos nuevos"
          description="Nombra los documentos que el investigador debe subir"
          checked={observation.addDocuments} onCheckedChange={(addDocuments) => update({ addDocuments })}
          summary={countLabel(requestedCount, 'documento nuevo', 'documentos nuevos')}
          error={issues.includes('REQUESTED') ? 'Agrega al menos un documento' : undefined}
          hasStoredContent={requestedCount > 0}>
          <RequestedDocumentsEditor value={observation.requestedDocuments}
            onChange={(requestedDocuments) => update({ requestedDocuments })}
            suggestions={suggestions} showError={issues.includes('REQUESTED')} />
          <p aria-live="polite" aria-atomic="true" className="m-0 font-mono text-xs tabular-nums text-muted-foreground">
            {requestedCount} de {REQUESTED_DOCUMENTS_MAX}
          </p>
        </ReviewRequestCard>
        <ReviewRequestCard icon={SlidersHorizontal} title="Habilitar campos editables"
          description="Elige los datos del protocolo que el investigador podrá corregir"
          checked={observation.enableFields} onCheckedChange={(enableFields) => update({ enableFields })}
          summary={countLabel(fieldsCount, 'campo habilitado', 'campos habilitados')}
          error={issues.includes('FIELDS') ? 'Habilita al menos un campo' : undefined}
          hasStoredContent={observation.editableFields.length > 0}>
          <EditableFieldsSelect id={`${id}-editable-fields`} value={observation.editableFields}
            onChange={(editableFields) => update({ editableFields })} typeName={typeName} />
        </ReviewRequestCard>
      </div>
    </div>
  </div>
}
