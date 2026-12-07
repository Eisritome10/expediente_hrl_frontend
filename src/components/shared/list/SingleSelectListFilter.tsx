import { Input, Stack } from '@hrl/core-ui'
import { ListFiltersPanel } from '@/components/shared/list/ListFiltersPanel'

export function SingleSelectListFilter<V extends string>({ value, onApply, label, allLabel, options, ariaLabel, description }: {
  value: V | ''
  onApply(value: V | ''): void
  label: string
  allLabel: string
  options: { value: V; label: string }[]
  ariaLabel: string
  description: string
}) {
  return <ListFiltersPanel<V | ''> value={value} clearedValue="" activeCount={value ? 1 : 0}
    onApply={onApply} ariaLabel={ariaLabel} description={description}>
    {(draft, setDraft) => <Stack className="ex-filters__fields">
      <Input kind="select" label={label} options={[{ value: 'all', label: allLabel }, ...options]}
        value={draft || 'all'} onChange={(event) => setDraft(event.target.value === 'all' ? '' : event.target.value as V)} />
    </Stack>}
  </ListFiltersPanel>
}
