import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { toSearchParam } from '@/lib/infinite-list'

export function useListSearch(input: string): string | undefined {
  const debounced = useDebouncedValue(input, 300)
  return toSearchParam(input) ? toSearchParam(debounced) : undefined
}
