import { useId, useState } from 'react'
import { Button, Icon, Stack, cx } from '@hrl/core-ui'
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
  ]
  const count = sections.reduce((total, section) => total + section.names.length, 0)
  const countLabel = `${count} ${count === 1 ? 'solicitud' : 'solicitudes'}`

  return <aside aria-label="Resumen de la observación" aria-live="polite"
    className="ex-review-request-summary">
    <Button tone="plain" type="button" aria-expanded={expanded} aria-controls={`${id}-content`}
      onClick={() => setExpanded(!expanded)}
      className="ex-review-request-summary__toggle">
      <span className="ex-review-request-summary__label">Resumen de la observación</span>
      <span className="ex-review-request-summary__count">{countLabel}</span>
      <Icon name="sh-chevron-down" size={16} className={cx('ex-review-request-summary__chevron', expanded && 'ex-review-request-summary__chevron--expanded')} />
    </Button>
    <Stack as="header" direction="row" wrap align="center" justify="between" gap={2} className="ex-review-request-summary__header">
      <h3 id={`${id}-title`} className="ex-review-request-summary__title">Resumen de la observación</h3>
      <span className="ex-review-request-summary__count ex-review-request-summary__count--muted">{countLabel}</span>
    </Stack>
    <Stack gap={4} id={`${id}-content`} className={cx('ex-review-request-summary__content', !expanded && 'ex-review-request-summary__content--collapsed')}>
      <Stack gap={2}>
        <Stack direction="row" align="start" justify="between" gap={2}>
          <p className="ex-review-request-summary__type">{typeName}</p>
          <Button type="button" tone="plain" className="ex-review-request-summary__edit" onClick={onEditObservation}>Editar</Button>
        </Stack>
        <p className="ex-review-request-summary__description">{observation.text.trim() || 'Sin descripción'}</p>
      </Stack>
      {count === 0 && <p className="ex-review-note">Observación solo informativa</p>}
      {sections.map((section) => <section key={section.title} className="ex-review-request-summary__section">
        <h4 className="ex-review-request-summary__section-title">{section.title}</h4>
        {section.names.length > 0 ? <ul className="ex-review-request-summary__list">
          {section.names.map((name, index) => <li key={`${index}-${name}`} className="ex-review-request-summary__name">{name}</li>)}
        </ul> : <p className="ex-review-note">Ninguno</p>}
      </section>)}
    </Stack>
  </aside>
}
