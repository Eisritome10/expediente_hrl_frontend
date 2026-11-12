import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'
import { inputClassName, inputInvalidClassName, inputValidClassName } from '@/components/shadcn/input'

function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  const invalid = props['aria-invalid'] === true || props['aria-invalid'] === 'true'

  return (
    <textarea
      data-slot="textarea"
      className={cn(
        inputClassName,
        'h-auto min-h-16 resize-y',
        invalid ? inputInvalidClassName : inputValidClassName,
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
