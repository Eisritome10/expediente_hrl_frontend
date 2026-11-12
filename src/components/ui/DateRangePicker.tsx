import { forwardRef, useState } from 'react'
import { CalendarBlankIcon } from '@phosphor-icons/react'
import type { DateRange } from 'react-day-picker'
import { Calendar } from '@/components/shadcn/calendar'
import { inputClassName, inputValidClassName } from '@/components/shadcn/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/shadcn/popover'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { formatDisplayDate, parseIsoDate, toIsoDate } from '@/lib/iso-date'

export interface DateRangeValue {
  from: string
  to: string
}

export interface DateRangePickerProps {
  id?: string
  value: DateRangeValue
  /** Solo se invoca con un rango completo (from <= to) o con { from: '', to: '' } al restablecer. */
  onChange: (value: DateRangeValue) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  'aria-label'?: string
}

export const DateRangePicker = forwardRef<HTMLButtonElement, DateRangePickerProps>(
  function DateRangePicker(
    {
      id,
      value,
      onChange,
      placeholder = 'Trimestre actual',
      disabled,
      className,
      'aria-label': ariaLabel,
    },
    ref,
  ) {
    const [open, setOpen] = useState(false)
    const [draft, setDraft] = useState<DateRange | undefined>(undefined)
    const [anchor, setAnchor] = useState<Date | undefined>(undefined)
    const { from, to } = value
    const hasRange = Boolean(from && to)

    function handleDayClick(day: Date) {
      if (!anchor) {
        setAnchor(day)
        setDraft({ from: day, to: undefined })
        return
      }

      const [a, b] = day < anchor ? [day, anchor] : [anchor, day]
      onChange({ from: toIsoDate(a), to: toIsoDate(b) })
      setDraft({ from: a, to: b })
      setAnchor(undefined)
      setOpen(false)
    }

    return (
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (next) {
            setDraft({ from: parseIsoDate(from), to: parseIsoDate(to) })
            setAnchor(undefined)
          }
        }}
      >
        <PopoverTrigger asChild>
          <button
            ref={ref}
            id={id}
            type="button"
            disabled={disabled}
            aria-label={ariaLabel}
            aria-haspopup="dialog"
            className={cn(
              inputClassName,
              inputValidClassName,
              'flex items-center justify-between gap-2 text-left',
              className,
            )}
          >
            <span className={cn(!hasRange && 'text-placeholder')}>
              {hasRange ? `${formatDisplayDate(from)} – ${formatDisplayDate(to)}` : placeholder}
            </span>
            <CalendarBlankIcon size={16} className="shrink-0 text-text-muted" aria-hidden />
          </button>
        </PopoverTrigger>
        <PopoverContent>
          <Calendar
            mode="range"
            selected={draft}
            defaultMonth={draft?.from}
            numberOfMonths={1}
            onDayClick={handleDayClick}
          />
          {hasRange && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-2 w-full"
              onClick={() => {
                onChange({ from: '', to: '' })
                setDraft(undefined)
                setAnchor(undefined)
                setOpen(false)
              }}
            >
              Usar trimestre actual
            </Button>
          )}
        </PopoverContent>
      </Popover>
    )
  },
)
