import type { ReactNode, Ref } from 'react'
import { Icon, Stack, Grid, cx } from '@hrl/core-ui'

export interface DataTableToolbarProps {
  search?: {
    value: string
    onChange(value: string): void
    label: string
    placeholder: string
    inputRef?: Ref<HTMLInputElement>
  }
  children?: ReactNode
  actions?: ReactNode
}

export function DataTableToolbar({ search, children, actions }: DataTableToolbarProps) {
  const { inputRef, value, onChange, label, placeholder } = search ?? {}
  return (
    <Grid data-slot="data-table-toolbar" gap={3} className={cx('ex-data-table-toolbar', search && 'ex-data-table-toolbar--search')}>
      {onChange && (
        <div data-slot="data-table-search" className="ex-data-table-toolbar__search">
          <span className="ex-data-table-toolbar__icon" aria-hidden="true"><Icon name="sh-search" /></span>
          {/* hrl-nativo: Input del kit no reenvía ref ni admite type="search". */}
          <input ref={inputRef} type="search" value={value} onChange={(event) => onChange(event.target.value)}
            aria-label={label} placeholder={placeholder} className="hrl-field__input ex-data-table-toolbar__input" />
        </div>
      )}
      {(children || actions) && <Stack data-slot="data-table-toolbar-actions" gap={2} className="ex-data-table-toolbar__actions">
        {children}
        {actions}
      </Stack>}
    </Grid>
  )
}
