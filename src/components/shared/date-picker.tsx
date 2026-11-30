import { useId, useRef, useState, type ComponentProps, type Ref } from 'react'
import { CalendarIcon } from 'lucide-react'
import { es } from 'react-day-picker/locale'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatDisplayDate, parseIsoDate, toIsoDate } from '@/lib/iso-date'
import { cn } from '@/lib/utils'

export interface DatePickerProps extends Pick<ComponentProps<'button'>,
  'id' | 'autoFocus' | 'tabIndex' | 'aria-invalid' | 'aria-required' | 'aria-describedby'> {
  value: string
  onChange(value: string): void
  onBlur?(): void
  disabled?: boolean
  readOnly?: boolean
  min?: string
  max?: string
  placeholder?: string
  ref?: Ref<HTMLButtonElement>
}

export function DatePicker({
  value, onChange, onBlur, disabled, readOnly, min, max, placeholder = 'Selecciona una fecha', ref, ...props
}: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const openRef = useRef(false)
  const valueId = useId()
  const selected = parseIsoDate(value)
  const minimum = min ? parseIsoDate(min) : undefined
  const maximum = max ? parseIsoDate(max) : undefined

  function handleOpenChange(next: boolean) {
    if (next && (disabled || readOnly)) return
    openRef.current = next
    setOpen(next)
  }

  return (
    <Popover modal open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          {...props}
          ref={ref}
          data-slot="date-picker-trigger"
          data-form-autofocus={props.autoFocus || undefined}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-readonly={readOnly || undefined}
          aria-label={props.id ? undefined : value ? `Cambiar fecha: ${formatDisplayDate(value)}` : placeholder}
          aria-describedby={[props['aria-describedby'], props.id && valueId].filter(Boolean).join(' ') || undefined}
          onBlur={() => { if (!openRef.current) onBlur?.() }}
          className={cn('h-8 w-full justify-start font-mono font-normal tabular-nums focus-visible:outline-offset-[-2px] focus:outline-solid focus:outline-2 focus:outline-ring focus:outline-offset-[-2px] data-[state=open]:outline-solid data-[state=open]:outline-2 data-[state=open]:outline-ring data-[state=open]:outline-offset-[-2px]', !value && 'text-muted-foreground')}
        >
          <CalendarIcon aria-hidden="true" className="size-4" />
          <span id={valueId}>{formatDisplayDate(value) || placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0" aria-label="Elegir fecha">
        <Calendar
          mode="single"
          locale={es}
          autoFocus
          selected={selected}
          defaultMonth={selected}
          captionLayout="dropdown"
          startMonth={new Date(1990, 0)}
          endMonth={new Date(new Date().getFullYear() + 10, 11)}
          formatters={{ formatMonthDropdown: (date) => date.toLocaleString('es', { month: 'long' }) }}
          disabled={[
            ...(minimum ? [{ before: minimum }] : []),
            ...(maximum ? [{ after: maximum }] : []),
          ]}
          onSelect={(date) => {
            if (disabled || readOnly) return
            onChange(date ? toIsoDate(date) : '')
            handleOpenChange(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
