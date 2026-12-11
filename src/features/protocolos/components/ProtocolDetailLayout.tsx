import { useId, type ReactNode, type ReactElement } from 'react'
import { Button, Grid, Icon, Stack, cx } from '@hrl/core-ui'
import { StatusBadge } from '@/components/shared/status-badge'
import { ProtocolCommitteeBadge } from '@/features/protocolos/components/ProtocolCommitteeBadge'
import { ProtocolStatusBadge } from '@/features/protocolos/components/ProtocolStatusBadge'
import type { Committee, ProtocolStage } from '@/types/entities'

export function DetailRow({ label, value, mono = false, wide = false }: { label: string; value: ReactNode; mono?: boolean; wide?: boolean }): ReactElement {
  return (
    <Grid columns={1} gap={1} data-slot="protocol-detail-row" className={cx('ex-protocolo-detail__row', wide && 'ex-protocolo-detail__row--wide')}>
      <dt data-slot="protocol-detail-label" className="ex-protocolo-detail__label">{label}</dt>
      <dd data-slot="protocol-detail-value" className={cx('ex-protocolo-detail__value', mono && 'ex-protocolo-detail__number')}>{value || '—'}</dd>
    </Grid>
  )
}

export function DetailSection({ title, className, children }: { title: string; className?: string; children: ReactNode }): ReactElement {
  return (
    <Stack as="section" gap={3} data-slot="protocol-detail-section" className={cx('ex-protocolo-detail__section', className)}>
      <h3 data-slot="protocol-detail-heading" className="ex-protocolo-detail__subtitle ex-protocolo-detail__subtitle--accent">{title}</h3>
      <dl data-slot="protocol-detail-list" className="ex-protocolo-detail__list">{children}</dl>
    </Stack>
  )
}

export function ProtocolDataCard({ open, onToggle, description, children }: { open: boolean; onToggle: () => void; description: string; children: ReactNode }): ReactElement {
  const contentId = useId()

  return (
    // hrl-nativo: Card no reenvía los atributos y encabezados de esta composición.
    <section className="ex-surface ex-protocolo-detail__surface">
      <header className="ex-protocolo-history__header">
        <h2 data-slot="card-title" className="ex-protocolo-history__title">
          <Button type="button" tone="plain" className="ex-protocolo-history__toggle" aria-expanded={open} aria-controls={contentId} onClick={onToggle}>
            <span className="ex-protocolo-history__label">Datos del protocolo</span>
            <span className="ex-protocolo-history__action"><span>{open ? 'Ocultar' : 'Mostrar'}</span><Icon name="sh-chevron-down" className={cx('ex-protocolo-history__chevron', open && 'ex-icon--flip')} /></span>
          </Button>
        </h2>
        <p className="ex-protocolo-detail__description">{description}</p>
      </header>
      {open && <hr className="ex-protocolo-history__separator" />}
      <div id={contentId} hidden={!open} className="ex-protocolo-history__content">
        <div data-slot="protocol-detail-sections" className="ex-protocolo-detail__sections">{children}</div>
      </div>
    </section>
  )
}

export function ProtocolDetailHero({ expedientNumber, currentCommittee, stage, isAmendment, title, meta }: {
  expedientNumber: string; currentCommittee: Committee | null; stage: ProtocolStage; isAmendment: boolean; title: string
  meta: readonly { label: string; value: string }[]
}): ReactElement {
  return (
    <section className="ex-surface ex-protocolo-detail__hero" aria-label="Resumen del protocolo">
      <div className="ex-protocolo-detail__hero-badges">
        <span className="ex-protocolo-detail__hero-code">N° {expedientNumber}</span>
        <ProtocolCommitteeBadge currentCommittee={currentCommittee} />
        <ProtocolStatusBadge stage={stage} />
        {isAmendment && <StatusBadge tone="neutral">Enmienda</StatusBadge>}
      </div>
      <h2 data-slot="protocol-hero-title" className="ex-protocolo-detail__hero-title">{title}</h2>
      <ul className="ex-protocolo-detail__hero-meta">
        {meta.map((item) => (
          <li key={item.label} className="ex-protocolo-detail__hero-meta-item">
            <span>{item.label}:</span>
            <strong>{item.value}</strong>
          </li>
        ))}
      </ul>
    </section>
  )
}
