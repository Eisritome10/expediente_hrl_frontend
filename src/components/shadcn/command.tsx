import { forwardRef } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Command as CommandPrimitive } from 'cmdk'
import { ScrollArea } from '@/components/shadcn/scroll-area'
import { cn } from '@/lib/cn'

function Command({ className, ...props }: ComponentProps<typeof CommandPrimitive>) {
  return (
    <CommandPrimitive
      data-slot="command"
      className={cn('flex w-full flex-col gap-3 text-text', className)}
      {...props}
    />
  )
}

const CommandInput = forwardRef<
  HTMLInputElement,
  ComponentProps<typeof CommandPrimitive.Input> & { icon?: ReactNode }
>(function CommandInput({ className, icon, ...props }, ref) {
  return (
    <div data-slot="command-input-wrapper" className="relative">
      {icon && (
        <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-text-muted" aria-hidden>
          {icon}
        </span>
      )}
      <CommandPrimitive.Input
        ref={ref}
        data-slot="command-input"
        className={cn(
          'w-full rounded-lg border border-border-strong bg-surface py-3 pr-3.5 pl-10 text-sm text-text placeholder:text-placeholder focus:border-brand-500 focus:ring-2 focus:ring-brand-500/40 focus:outline-none',
          className,
        )}
        {...props}
      />
    </div>
  )
})

function CommandList({ className, ...props }: ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <ScrollArea type="auto" viewportClassName="max-h-[min(24rem,50dvh)]">
      <CommandPrimitive.List
        data-slot="command-list"
        className={cn('px-1', className)}
        {...props}
      />
    </ScrollArea>
  )
}

function CommandEmpty({ className, ...props }: ComponentProps<typeof CommandPrimitive.Empty>) {
  return (
    <CommandPrimitive.Empty
      data-slot="command-empty"
      className={cn('px-2.5 py-6 text-center text-sm text-text-muted', className)}
      {...props}
    />
  )
}

function CommandGroup({ className, ...props }: ComponentProps<typeof CommandPrimitive.Group>) {
  return (
    <CommandPrimitive.Group
      data-slot="command-group"
      className={cn(
        'flex flex-col gap-1 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-text-muted [&_[cmdk-group-items]]:flex [&_[cmdk-group-items]]:flex-col [&_[cmdk-group-items]]:gap-0.5',
        className,
      )}
      {...props}
    />
  )
}

function CommandItem({ className, ...props }: ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn(
        'group flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-text outline-none transition-colors data-[selected=true]:bg-brand-50 data-[selected=true]:text-brand-900 data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem }
