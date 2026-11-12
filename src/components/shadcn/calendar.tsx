import type { ComponentProps } from 'react'
import { CaretDownIcon, CaretLeftIcon, CaretRightIcon, CaretUpIcon } from '@phosphor-icons/react'
import { DayPicker } from 'react-day-picker'
import { es } from 'react-day-picker/locale'
import { cn } from '@/lib/cn'

function CalendarChevron({ orientation }: { orientation?: 'up' | 'down' | 'left' | 'right' }) {
  if (orientation === 'left') return <CaretLeftIcon size={16} aria-hidden />
  if (orientation === 'right') return <CaretRightIcon size={16} aria-hidden />
  if (orientation === 'up') return <CaretUpIcon size={16} aria-hidden />
  return <CaretDownIcon size={16} aria-hidden />
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  locale = es,
  weekStartsOn = 1,
  components,
  ...props
}: ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      data-slot="calendar"
      className={cn('w-fit', className)}
      showOutsideDays={showOutsideDays}
      locale={locale}
      weekStartsOn={weekStartsOn}
      classNames={{
        root: 'w-fit',
        months: 'relative flex flex-col gap-4',
        month: 'flex w-full flex-col gap-3',
        nav: 'absolute inset-x-0 top-0 flex w-full items-center justify-between',
        button_previous:
          'inline-flex size-8 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-wash hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 aria-disabled:opacity-40',
        button_next:
          'inline-flex size-8 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-wash hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 aria-disabled:opacity-40',
        month_caption: 'flex h-8 items-center justify-center',
        caption_label: 'text-sm font-semibold text-text capitalize',
        month_grid: 'w-full border-collapse',
        weekdays: 'flex',
        weekday: 'w-9 text-center text-xs font-medium text-text-muted capitalize',
        week: 'mt-1 flex w-full',
        day: 'relative size-9 p-0 text-center text-sm',
        day_button:
          'inline-flex size-9 items-center justify-center rounded-md text-sm text-text transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
        selected: '[&>button]:bg-action [&>button]:text-white [&>button:hover]:bg-action-hover',
        today: '[&>button]:font-bold [&>button]:ring-1 [&>button]:ring-brand-500',
        outside: '[&>button]:text-text-muted',
        disabled: '[&>button]:pointer-events-none [&>button]:opacity-40',
        hidden: 'invisible',
        ...classNames,
      }}
      components={{ Chevron: CalendarChevron, ...components }}
      {...props}
    />
  )
}

export { Calendar }
