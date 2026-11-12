import { forwardRef, useState } from 'react'
import { CalendarBlankIcon } from '@phosphor-icons/react'
import { Calendar } from '@/components/shadcn/calendar'
import {
  inputClassName,
  inputInvalidClassName,
  inputValidClassName,
} from '@/components/shadcn/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/shadcn/popover'
import { cn } from '@/lib/cn'

export interface DatePickerProps {
  id?: string
  /** '' o 'YYYY-MM-DD' (el mismo formato que usa hoy el estado del Dashboard). */
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  error?: string
  min?: string
  max?: string
  className?: string
  'aria-label'?: string
}

function parseIsoDate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return toIsoDate(date) === value ? date : undefined
}

function toIsoDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const DatePicker = forwardRef<HTMLButtonElement, DatePickerProps>(function DatePicker(
  {
    id,
    value,
    onChange,
    placeholder = 'Selecciona una fecha',
    disabled,
    error,
    min,
    max,
    className,
    'aria-label': ariaLabel,
  },
  ref,
) {
  const [open, setOpen] = useState(false)
  const selectedDate = parseIsoDate(value)
  const minDate = parseIsoDate(min ?? '')
  const maxDate = parseIsoDate(max ?? '')
  const disabledDays = [
    minDate ? { before: minDate } : undefined,
    maxDate ? { after: maxDate } : undefined,
  ].filter((matcher) => matcher !== undefined)
  const formattedValue = selectedDate
    ? `${String(selectedDate.getDate()).padStart(2, '0')}/${String(selectedDate.getMonth() + 1).padStart(2, '0')}/${String(selectedDate.getFullYear()).padStart(4, '0')}`
    : undefined

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          ref={ref}
          id={id}
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-invalid={Boolean(error)}
          className={cn(
            inputClassName,
            error ? inputInvalidClassName : inputValidClassName,
            'flex items-center justify-between gap-2 text-left',
            className,
          )}
        >
          <span className={cn(!selectedDate && 'text-placeholder')}>
            {formattedValue ?? placeholder}
          </span>
          <CalendarBlankIcon size={16} className="shrink-0 text-text-muted" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent>
        <Calendar
          mode="single"
          selected={selectedDate}
          defaultMonth={selectedDate}
          disabled={disabledDays}
          onSelect={(date) => {
            onChange(date ? toIsoDate(date) : '')
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
})
