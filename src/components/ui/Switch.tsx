import { useId } from 'react'
import { Switch as SwitchPrimitive } from '@/components/shadcn/switch'
import { cn } from '@/lib/cn'

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  description?: string
  disabled?: boolean
}) {
  const controlId = useId()
  const labelId = useId()
  const descriptionId = useId()

  return (
    <label
      htmlFor={controlId}
      className={cn(
        'flex items-start justify-between gap-4 rounded-lg border bg-surface px-4 py-3 transition-colors',
        checked ? 'border-brand-300 bg-brand-50/50' : 'border-border-strong',
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-brand-500',
      )}
    >
      <span className="flex flex-col gap-0.5">
        <span id={labelId} className="text-sm font-medium text-text">
          {label}
        </span>
        {description && (
          <span id={descriptionId} className="text-xs text-text-muted">
            {description}
          </span>
        )}
      </span>
      <SwitchPrimitive
        id={controlId}
        checked={checked}
        onCheckedChange={onChange}
        aria-labelledby={labelId}
        aria-describedby={description ? descriptionId : undefined}
        disabled={disabled}
      />
    </label>
  )
}
