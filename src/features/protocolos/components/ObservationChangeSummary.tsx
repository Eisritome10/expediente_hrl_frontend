import { FilePenLine, FilePlus2, ListChecks, MessageSquare } from 'lucide-react'
import { cn } from '@/lib/utils'
import { editableFieldsLabel, type MergeableObservation, type MergedObservation } from './observation-merge'
import { observationChangeLabels, type ObservationAudience } from './observation-change-labels'

export function ObservationChangeSummary({ merged, className, audience = 'researcher' }: {
  merged: Pick<MergedObservation<MergeableObservation>, 'mergedEditableFields' | 'replaceDocuments' | 'addDocuments'>
  audience?: ObservationAudience
  className?: string
}) {
  const labels = observationChangeLabels(audience)
  const fields = editableFieldsLabel(merged.mergedEditableFields)
  const hasDocuments = merged.replaceDocuments.length > 0
  const hasAdditions = merged.addDocuments.length > 0

  return <div className={cn('grid min-w-0 gap-2', className)}>
    <p className="m-0 text-xs font-semibold text-muted-foreground">{labels.title}</p>
    <ul className="m-0 grid list-none gap-3 p-0 text-sm [overflow-wrap:anywhere]">
      {fields && <li className="flex min-w-0 items-start gap-2"><ListChecks aria-hidden="true" className="mt-0.5 size-4 shrink-0" /><span><strong className="font-medium">{labels.fields}</strong> {fields}</span></li>}
      {hasDocuments && <li className="flex min-w-0 items-start gap-2"><FilePenLine aria-hidden="true" className="mt-0.5 size-4 shrink-0" /><span><strong className="font-medium">{labels.replaceDocuments}</strong> {merged.replaceDocuments.map((document, index) => <span key={document.fileId ?? index}>
        {index > 0 && ', '}{document.name} (v{document.version})
        {document.superseded && <span className="ml-2 bg-muted px-1.5 text-xs font-medium">Reemplazado</span>}
      </span>)}</span></li>}
      {hasAdditions && <li className="flex min-w-0 items-start gap-2"><FilePlus2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" /><span><strong className="font-medium">{labels.addDocuments}</strong> {merged.addDocuments.join(', ')}</span></li>}
      {!fields && !hasDocuments && !hasAdditions && <li className="flex min-w-0 items-start gap-2"><MessageSquare aria-hidden="true" className="mt-0.5 size-4 shrink-0" /><span>{labels.general}</span></li>}
    </ul>
  </div>
}
