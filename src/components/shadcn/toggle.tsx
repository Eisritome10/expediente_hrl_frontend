import type { ComponentProps } from 'react'
import { Toggle as TogglePrimitive } from 'radix-ui'
import { cn } from '@/lib/cn'

function Toggle({ className, ...props }: ComponentProps<typeof TogglePrimitive.Root>) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-md text-sm font-medium text-text transition-colors hover:bg-wash focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:pointer-events-none disabled:opacity-50 data-[state=on]:bg-wash-strong',
        className,
      )}
      {...props}
    />
  )
}

export { Toggle }
