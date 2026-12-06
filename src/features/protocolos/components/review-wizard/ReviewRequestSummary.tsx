import { useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EDITABLE_FIELD_LABELS, unionEditableFields } from '@/features/protocolos/components/protocol-editable-fields'
import { cn } from '@/lib/utils'
import type { ReviewDraftObservation } from '@/types/entities'

interface ReviewRequestSummaryProps {
  observation: ReviewDraftObservation
  typeName: string
  documents: { id: string; label: string }[]
  onEditObservation: () => void
}

export function ReviewRequestSummary({ observation, typeName, documents, onEditObservation }: ReviewRequestSummaryProps) {
  const id = useId()
  const [expanded, setExpanded] = useState(false)
  const sections = [
    { title: 'Documentos a modificar', names: observation.modifyDocuments
      ? documents.filter((document) => observation.fileIds.includes(document.id)).map((document) => document.label) : [] },
    { title: 'Documentos nuevos', names: observation.addDocuments ? observation.requestedDocuments.filter((name) => name.trim()) : [] },
    { title: 'Campos habilitados', names: observation.enableFields
      ? unionEditableFields([observation.editableFields]).map((field) => EDITABLE_FIELD_LABELS[field]) : [] },
  ]
  const count = sections.reduce((total, section) => total + section.names.length, 0)
  const countLabel = `${count} ${count === 1 ? 'solicitud' : 'solicitudes'}`

  return <aside aria-label="Resumen de tu observación" aria-live="polite"
    className="min-w-0 border border-muted bg-background lg:sticky lg:top-0 lg:col-start-2 lg:row-start-1">
    <button type="button" aria-expanded={expanded} aria-controls={`${id}-content`}
      onClick={() => setExpanded(!expanded)}
      className="flex min-h-11 w-full min-w-0 items-center gap-2 px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-[-2px] lg:hidden">
      <span className="min-w-0 flex-1 truncate text-sm font-semibold">Resumen de tu observación</span>
      <span className="shrink-0 font-mono text-xs tabular-nums">{countLabel}</span>
      <ChevronDown aria-hidden="true" className={cn('size-4 shrink-0', expanded && 'rotate-180')} />
    </button>
    <header className="hidden flex-wrap items-center justify-between gap-2 p-4 lg:flex">
      <h3 id={`${id}-title`} className="m-0 text-sm font-semibold">Resumen de tu observación</h3>
      <span className="font-mono text-xs tabular-nums text-muted-foreground">{countLabel}</span>
    </header>
    <div id={`${id}-content`} className={cn('min-w-0 space-y-4 border-t border-muted p-4 lg:block', !expanded && 'hidden')}>
      <div className="min-w-0 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <p className="m-0 min-w-0 text-sm font-semibold [overflow-wrap:anywhere]">{typeName}</p>
          <Button type="button" variant="ghost" className="min-h-11 shrink-0" onClick={onEditObservation}>Editar</Button>
        </div>
        <p className="m-0 line-clamp-3 whitespace-pre-line text-sm [overflow-wrap:anywhere]">{observation.text.trim() || 'Sin descripción'}</p>
      </div>
      {count === 0 && <p className="m-0 text-sm text-muted-foreground">Observación solo informativa</p>}
      {sections.map((section) => <section key={section.title} className="min-w-0 space-y-1.5">
        <h4 className="m-0 text-xs font-semibold">{section.title}</h4>
        {section.names.length > 0 ? <ul className="m-0 list-disc space-y-1 pl-4 text-sm">
          {section.names.map((name, index) => <li key={`${index}-${name}`} className="[overflow-wrap:anywhere]">{name}</li>)}
        </ul> : <p className="m-0 text-sm text-muted-foreground">Ninguno</p>}
      </section>)}
    </div>
  </aside>
}
