import type { ReactNode } from 'react'
import { DataTableRowActions, type RowAction } from '@/components/shared/data-table/data-table-row-actions'
import { Skeleton, Stack, Grid, cx } from '@hrl/core-ui'

const cardClassName = 'ex-surface ex-entity-card'

export function EntityCard({ title, kind, details, onOpen, badge, actions = [], actionsLabel = 'Acciones', children }: {
  title: string
  kind?: string
  details?: { label: string; value: ReactNode; wide?: boolean }[]
  onOpen?(): void
  badge?: ReactNode
  actions?: RowAction[]
  actionsLabel?: string
  children?: ReactNode
}) {
  return <Stack as="article" gap={2} data-slot="entity-card" className={cx(cardClassName, onOpen && 'ex-entity-card--interactive')}>
    {kind && <p className="ex-entity-card__kind">{kind}</p>}
    <Stack direction="row" align="center" justify="between" gap={2} className="ex-list__row">
      <h3 className="ex-entity-card__title">
        {/* hrl-nativo: botón estirado mediante ::after que conserva el foco y el título de la tarjeta. */}
        {onOpen ? <button data-slot="entity-card-open" type="button"
          className="ex-entity-card__open"
          onClick={(event) => { event.currentTarget.focus(); onOpen() }}>{title}</button> : title}
      </h3>
      {badge && <div className="ex-entity-card__badge">{badge}</div>}
      {actions.length > 0 && <div className="ex-entity-card__actions"><DataTableRowActions label={actionsLabel} actions={actions} /></div>}
    </Stack>
    {details && <Grid as="dl" columns={2} gap={2} className="ex-entity-card__details">
      {details.map(({ label, value, wide }) => <div key={label} className={cx('ex-entity-card__detail', wide && 'ex-entity-card__detail--wide')}>
        <dt className="ex-entity-card__kind">{label}</dt>
        <dd className="ex-entity-card__value">{value}</dd>
      </div>)}
    </Grid>}
    {children}
  </Stack>
}

export function EntityCardSkeleton() {
  return <Stack gap={2} data-slot="entity-card-skeleton" aria-hidden="true" className={cardClassName}>
    <Skeleton width="5rem" height="var(--space-3)" />
    <Stack direction="row" align="center" justify="between" gap={2}><Skeleton width="40%" height="var(--space-4)" /><Skeleton width="5rem" height="var(--space-5)" /></Stack>
    <Grid columns={2} gap={2}>
      {[false, false, true].map((wide, index) => <Stack gap={1} key={index} className={cx('ex-entity-card__detail', wide && 'ex-entity-card__detail--wide')}>
        <Skeleton width="4rem" height="var(--space-3)" /><Skeleton width="75%" height="var(--space-4)" />
      </Stack>)}
    </Grid>
  </Stack>
}
