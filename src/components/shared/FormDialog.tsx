import { ignoreNonUserBlur } from '@/lib/field-blur'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

interface FormDialogProps {
  title: string
  description?: ReactNode
  onClose(): void
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  variant?: 'dialog' | 'sheet'
  dismissible?: boolean
  className?: string
  bodyClassName?: string
  onEscapeKeyDown?: (event: KeyboardEvent) => void
}

const widths = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-3xl',
  xl: 'sm:max-w-5xl',
}

export function FormDialog({ title, description, onClose, children, footer, size = 'md',
  variant = 'dialog', dismissible = true, className, bodyClassName, onEscapeKeyDown }: FormDialogProps) {
  const [previous] = useState(() => document.activeElement instanceof HTMLElement ? document.activeElement : null)
  const content = useRef<HTMLDivElement>(null)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      queueMicrotask(() => {
        if (!mounted.current && previous?.isConnected) previous.focus()
      })
    }
  }, [previous])

  const isSheet = variant === 'sheet'
  const Root = isSheet ? Sheet : Dialog
  const Content = isSheet ? SheetContent : DialogContent
  const Header = isSheet ? SheetHeader : DialogHeader
  const Title = isSheet ? SheetTitle : DialogTitle
  const Description = isSheet ? SheetDescription : DialogDescription
  const Footer = isSheet ? SheetFooter : DialogFooter
  const hasDescription = description !== undefined && description !== null

  return (
    <Root open onOpenChange={(open) => { if (!open && dismissible) onClose() }}>
      <Content ref={content} onBlurCapture={ignoreNonUserBlur} className={cn('flex flex-col gap-0 overflow-hidden p-0', widths[size],
        isSheet ? 'h-dvh max-h-dvh w-full' : 'max-h-[calc(100dvh-2rem)]', className)}
        showCloseButton={!isSheet && dismissible}
        {...(!hasDescription ? { 'aria-describedby': undefined } : {})}
        onSubmit={(event) => event.stopPropagation()}
        onOpenAutoFocus={(event) => {
          const first = content.current?.querySelector<HTMLElement>('[data-form-autofocus], [autofocus]')
          if (first) {
            event.preventDefault()
            // Esperar a que el FocusScope padre se pause en diálogos anidados.
            requestAnimationFrame(() => {
              if (first.isConnected) first.focus({ preventScroll: true })
            })
          } else if (content.current?.contains(document.activeElement)) event.preventDefault()
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (!content.current?.isConnected && previous?.isConnected) previous.focus()
        }}
        onEscapeKeyDown={(event) => {
          onEscapeKeyDown?.(event)
          if (!dismissible) event.preventDefault()
        }}
        onInteractOutside={(event) => {
          const target = event.target
          if (!dismissible || (target instanceof Element && target.closest('[data-sonner-toaster]'))) event.preventDefault()
        }}>
        <Header className="shrink-0 p-4 pr-14">
          <Title>{title}</Title>
          {hasDescription && <Description asChild><div>{description}</div></Description>}
        </Header>
        <div data-slot="form-dialog-body" className={cn('min-h-0 flex-1 overflow-y-auto p-4', bodyClassName)}>{children}</div>
        {footer != null && <Footer className="shrink-0 p-4">{footer}</Footer>}
        {isSheet && dismissible && <SheetClose asChild>
          <Button data-form-dismiss type="button" variant="ghost" size="icon" className="absolute top-3 right-3" aria-label="Cerrar"><X aria-hidden="true" /></Button>
        </SheetClose>}
      </Content>
    </Root>
  )
}
