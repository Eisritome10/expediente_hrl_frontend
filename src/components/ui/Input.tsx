import {
  Children,
  Fragment,
  createContext,
  forwardRef,
  isValidElement,
  use,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentProps,
  type FocusEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { EyeIcon, EyeSlashIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { cn } from '@/lib/cn'
import { Input as InputPrimitive } from '@/components/shadcn/input'
import { Label } from '@/components/shadcn/label'
import {
  Select as SelectPrimitive,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select'
import { Textarea as TextareaPrimitive } from '@/components/shadcn/textarea'

interface FormFieldContextValue {
  fieldId: string
  hintId: string
  errorId: string
  hasHint: boolean
  hasError: boolean
}

const FormFieldContext = createContext<FormFieldContextValue | null>(null)

/** Vincula el control con su ayuda y su error (aria-describedby) sin que cada formulario lo cablee a mano. */
function useFieldA11y(id: string | undefined, error: string | undefined) {
  const ctx = use(FormFieldContext)
  const linked = ctx !== null && ctx.fieldId === id
  const describedBy = linked
    ? [ctx.hasHint ? ctx.hintId : null, ctx.hasError ? ctx.errorId : null].filter(Boolean).join(' ') || undefined
    : undefined
  return { describedBy, invalid: Boolean(error) || (linked && ctx.hasError) }
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, error, id, ...props },
  ref,
) {
  const { describedBy, invalid } = useFieldA11y(id, error)
  return (
    <InputPrimitive
      ref={ref}
      id={id}
      aria-invalid={invalid}
      aria-describedby={describedBy}
      className={className}
      {...props}
    />
  )
})

export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, 'type'>>(function PasswordInput(
  { className, error, id, ...props },
  ref,
) {
  const [visible, setVisible] = useState(false)
  const { describedBy, invalid } = useFieldA11y(id, error)
  return (
    <div className="relative">
      <InputPrimitive
        ref={ref}
        id={id}
        type={visible ? 'text' : 'password'}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        className={cn('pr-11', className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
        className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface-muted hover:text-text"
      >
        {visible ? <EyeSlashIcon size={18} /> : <EyeIcon size={18} />}
      </button>
    </div>
  )
})

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, error, id, rows = 3, ...props },
  ref,
) {
  const { describedBy, invalid } = useFieldA11y(id, error)
  return (
    <TextareaPrimitive
      ref={ref}
      id={id}
      rows={rows}
      aria-invalid={invalid}
      aria-describedby={describedBy}
      className={className}
      {...props}
    />
  )
})

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: string
}

const EMPTY_VALUE = '__empty__'

function optionText(children: ReactNode): string {
  return Children.toArray(children)
    .map((child) => (isValidElement<{ children?: ReactNode }>(child) ? optionText(child.props.children) : String(child)))
    .join('')
}

function parseOptions(children: ReactNode): { value: string; label: ReactNode; disabled?: boolean }[] {
  return Children.toArray(children).flatMap((child) => {
    if (Array.isArray(child)) return parseOptions(child)
    if (!isValidElement<ComponentProps<'option'>>(child)) return []
    if (child.type === Fragment) return parseOptions(child.props.children)
    if (child.type !== 'option') return []

    return [{
      value: child.props.value !== undefined ? String(child.props.value) : optionText(child.props.children),
      label: child.props.children,
      disabled: child.props.disabled,
    }]
  })
}

export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(
  {
    className,
    error,
    id,
    children,
    value,
    defaultValue,
    onChange,
    onBlur,
    name,
    disabled,
    autoFocus,
    title,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  },
  ref,
) {
  // Solo se adaptan estos atributos de select; multiple, size, form y los demás se descartan. No admite optgroup.
  const { describedBy, invalid } = useFieldA11y(id, error)
  const [inner, setInner] = useState(() => String(defaultValue ?? ''))
  const current = value !== undefined ? String(value) : inner
  const openRef = useRef(false)
  const options = parseOptions(children)
  const hasEmptyOption = options.some((option) => option.value === '')

  return (
    <SelectPrimitive
      name={name}
      disabled={disabled}
      value={current === '' && hasEmptyOption ? EMPTY_VALUE : current}
      onValueChange={(v) => {
        const real = v === EMPTY_VALUE ? '' : v
        if (value === undefined) setInner(real)
        onChange?.({
          target: { value: real, name: name ?? '' },
          currentTarget: { value: real, name: name ?? '' },
          type: 'change',
        } as unknown as ChangeEvent<HTMLSelectElement>)
      }}
      onOpenChange={(next) => {
        openRef.current = next
        if (!next) {
          onBlur?.({
            target: { name: name ?? '', value: current },
            type: 'blur',
          } as unknown as FocusEvent<HTMLSelectElement>)
        }
      }}
    >
      <SelectTrigger
        ref={ref}
        id={id}
        autoFocus={autoFocus}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        title={title}
        className={cn(current === '' && 'text-placeholder', className)}
        onBlur={(event) => {
          if (!openRef.current) onBlur?.(event as unknown as FocusEvent<HTMLSelectElement>)
        }}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value === '' ? EMPTY_VALUE : option.value}
            disabled={option.disabled}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </SelectPrimitive>
  )
})

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}: {
  label: string
  htmlFor: string
  error?: string
  /** Ayuda breve y permanente bajo el control (formato esperado, para qué sirve el dato). */
  hint?: string
  required?: boolean
  children: ReactNode
}) {
  const baseId = useId()
  const ctx: FormFieldContextValue = {
    fieldId: htmlFor,
    hintId: `${baseId}-hint`,
    errorId: `${baseId}-error`,
    hasHint: Boolean(hint),
    hasError: Boolean(error),
  }

  return (
    <FormFieldContext value={ctx}>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={htmlFor}>
          {label}
          {required && (
            <>
              <span className="text-red-700" aria-hidden>
                {' '}
                *
              </span>
              <span className="sr-only"> (obligatorio)</span>
            </>
          )}
        </Label>
        {children}
        {hint && (
          <p id={ctx.hintId} className="text-xs text-text-muted">
            {hint}
          </p>
        )}
        {error && (
          <p id={ctx.errorId} role="alert" className="flex items-start gap-1.5 text-sm text-red-700">
            <WarningCircleIcon size={16} weight="fill" className="mt-0.5 shrink-0" aria-hidden />
            {error}
          </p>
        )}
      </div>
    </FormFieldContext>
  )
}
