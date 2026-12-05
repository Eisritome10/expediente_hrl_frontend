import { ignoreNonUserBlur } from '@/lib/field-blur'
import { useId, type ReactNode } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useTheme } from '@/lib/theme'

export function AuthScreen({ title, description, children, footer, back }: {
  title: string
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  /** Enlace de retorno que se muestra encima de la tarjeta. */
  back?: ReactNode
}) {
  const titleId = useId()
  const { theme, toggleTheme } = useTheme()

  return (
    <div data-slot="auth-screen" onBlurCapture={ignoreNonUserBlur} className="flex min-h-dvh flex-col bg-background p-4 font-sans text-sm text-foreground sm:p-8">
      <main data-slot="auth-main" className="my-auto w-full max-w-sm self-center py-4" aria-labelledby={titleId}>
        {back != null && <div data-slot="auth-back" className="mb-3">{back}</div>}
        <Card className="gap-6 p-6 text-left">
          <header data-slot="auth-brand" className="flex items-center gap-3">
            <img data-slot="auth-logo" src="/icono-hrl.png" alt="" className="size-8 shrink-0 object-contain" />
            <span data-slot="auth-brand-name" className="min-w-0 flex-1 text-xs font-semibold">Hospital Regional de Loreto · OADI</span>
            <Button type="button" variant="ghost" size="icon" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Activar tema claro' : 'Activar tema oscuro'}>
              {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            </Button>
          </header>
          <div data-slot="auth-heading" className="flex flex-col gap-2">
            <h1 data-slot="auth-title" id={titleId} className="text-title font-semibold">{title}</h1>
            {description != null && <p data-slot="auth-description" className="text-xs leading-relaxed text-muted-foreground">{description}</p>}
          </div>
          <div data-slot="auth-content" className="flex flex-col gap-4">{children}</div>
          {footer != null && <div data-slot="auth-footer" className="text-center">{footer}</div>}
        </Card>
      </main>
    </div>
  )
}
