import { useId, useState, type ReactNode } from 'react'
import { Button, Icon, cx } from '@hrl/core-ui'

export function ProtocolHistoryCard({ title, summary, description, children }: { title: string; summary?: string; description?: string; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  const contentId = useId()
  return (
    <section className="ex-surface ex-protocolo-history">
      <header className="ex-protocolo-history__header">
        <h2 data-slot="card-title" className="ex-protocolo-history__title">
          <Button type="button" tone="plain" className="ex-protocolo-history__toggle" aria-expanded={open} aria-controls={contentId} onClick={() => setOpen((value) => !value)}>
            <span data-slot="history-title" className="ex-protocolo-history__label">{title}{summary !== undefined && <span className="ex-protocolo-history__summary">{summary}</span>}</span>
            <span className="ex-protocolo-history__action"><span>{open ? 'Ocultar' : 'Mostrar'}</span><Icon name="sh-chevron-down" className={cx('ex-protocolo-history__chevron', open && 'ex-icon--flip')} /></span>
          </Button>
        </h2>
        {description !== undefined && <p className="ex-protocolo-detail__description">{description}</p>}
      </header>
      {open && <hr className="ex-protocolo-history__separator" />}
      <div id={contentId} hidden={!open} className="ex-protocolo-history__content">{children}</div>
    </section>
  )
}
