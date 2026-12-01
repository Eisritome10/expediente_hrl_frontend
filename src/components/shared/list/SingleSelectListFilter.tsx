import { useId } from 'react'
import { ListFiltersPanel } from '@/components/shared/list/ListFiltersPanel'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export function SingleSelectListFilter<V extends string>({ value, onApply, label, allLabel, options, ariaLabel, description }: {
  value: V | ''
  onApply(value: V | ''): void
  label: string
  allLabel: string
  options: { value: V; label: string }[]
  ariaLabel: string
  description: string
}) {
  const id = useId()
  return <ListFiltersPanel<V | ''> value={value} clearedValue="" activeCount={value ? 1 : 0}
    onApply={onApply} ariaLabel={ariaLabel} description={description}>
    {(draft, setDraft) => <div className="flex flex-col gap-4 py-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>{label}</Label>
        <Select value={draft || 'all'} onValueChange={(next) => setDraft(next === 'all' ? '' : next as V)}>
          <SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{allLabel}</SelectItem>
            {options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    </div>}
  </ListFiltersPanel>
}
