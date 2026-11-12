import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

const inputClassName =
  'h-9 w-full rounded-md border border-input bg-surface px-3 py-1 text-sm text-text transition-colors placeholder:text-placeholder focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-muted disabled:text-text-muted read-only:bg-surface-muted'

// Estados excluyentes: cada control aplica solo el válido o el inválido.
const inputValidClassName =
  'border-border-strong hover:border-text-muted focus:border-brand-500 focus:ring-brand-500/30'
const inputInvalidClassName =
  'border-red-600 hover:border-red-700 focus:border-red-600 focus:ring-red-600/25 focus-visible:ring-red-600/25'

function Input({ className, type, ...props }: ComponentProps<'input'>) {
  const invalid = props['aria-invalid'] === true || props['aria-invalid'] === 'true'

  return (
    <input
      data-slot="input"
      type={type}
      className={cn(inputClassName, invalid ? inputInvalidClassName : inputValidClassName, className)}
      {...props}
    />
  )
}

export { Input, inputClassName, inputValidClassName, inputInvalidClassName }
