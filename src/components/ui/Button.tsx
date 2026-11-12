import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { Button as ButtonPrimitive } from '@/components/shadcn/button'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  loading?: boolean
  size?: 'default' | 'sm' | 'lg' | 'icon'
}

const variantMap = {
  primary: 'default',
  secondary: 'outline',
  ghost: 'ghost',
  danger: 'destructive',
} as const

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'default', loading = false, disabled, children, ...props },
  ref,
) {
  return (
    <ButtonPrimitive
      ref={ref}
      disabled={disabled || loading}
      variant={variantMap[variant]}
      size={size}
      className={className}
      {...props}
    >
      {loading && (
        <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
      )}
      {children}
    </ButtonPrimitive>
  )
})
