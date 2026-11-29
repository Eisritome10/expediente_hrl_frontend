import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Button, Dialog, Stack } from '@hrl/core-ui'

export interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  cancelTone?: 'ghost' | 'danger'
  loading?: boolean
  tone?: 'danger' | 'brand'
}

export function ConfirmDialog({
  open, onClose, onConfirm, title, description, confirmLabel = 'Eliminar',
  cancelLabel = 'Cancelar', cancelTone = 'ghost', loading = false, tone = 'danger',
}: ConfirmDialogProps) {
  if (!open) return null

  return (
    <Dialog title={title} onClose={onClose} closeButton={false}
      maxWidth="calc(var(--space-6) * 14)"
      footer={
        <Stack direction="row" wrap justify="end" gap={2}>
          <Button tone={cancelTone} onClick={onClose}>{cancelLabel}</Button>
          <Button tone={tone === 'danger' ? 'danger' : 'cta'} loading={loading} loadingText={confirmLabel} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </Stack>
      }>
      <SharedDialogBody onClose={onClose}>{description}</SharedDialogBody>
    </Dialog>
  )
}

/** Puente de foco y cierre: Dialog no atrapa foco ni permite bloquear Esc/overlay. */
export function SharedDialogBody({ children, onClose, blocking = false }: {
  children: ReactNode
  onClose?: () => void
  blocking?: boolean
}) {
  const root = useRef<HTMLDivElement>(null)
  const descriptionId = useId()
  const lifecycle = useRef({ onClose, blocking })
  useLayoutEffect(() => { lifecycle.current = { onClose, blocking } })

  useEffect(() => {
    const body = root.current
    const dialog = body?.closest<HTMLElement>('[role="dialog"]')
    if (!body || !dialog) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.setAttribute('aria-describedby', descriptionId)
    const controls = () => Array.from(dialog.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]',
    ))
    // La X de cerrar (hrl-modal__cerrar) es el primer control del diálogo, pero no es
    // contenido útil para empezar: si nada más tiene foco (p. ej. un diálogo de solo
    // botones, sin autoFocus), caía ahí y mostraba su anillo de foco apenas se abría.
    const focusFirst = () => {
      const items = controls()
      const target = items.find((item) => !item.classList.contains('hrl-modal__cerrar')) ?? items[0] ?? body
      target.focus()
    }
    // Si un control ya tiene foco (p. ej. un campo con `autoFocus`, aplicado
    // por React antes de este efecto), no se lo quitamos: eso disparaba su
    // validación onBlur contra un campo vacío apenas se abría el diálogo.
    if (!(document.activeElement instanceof HTMLElement) || !dialog.contains(document.activeElement)) {
      focusFirst()
    }
    const isTop = () => {
      const dialogs = document.querySelectorAll('[aria-modal="true"], dialog[open]')
      return dialogs[dialogs.length - 1] === dialog
    }
    const keyboard = (event: globalThis.KeyboardEvent) => {
      if (!isTop()) return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopImmediatePropagation()
        if (!lifecycle.current.blocking) lifecycle.current.onClose?.()
      } else if (event.key === 'Tab') {
        const items = controls()
        const first = items[0]
        const last = items[items.length - 1]
        if (!first || !last) {
          event.preventDefault()
          body.focus()
        } else if (!dialog.contains(document.activeElement) || document.activeElement === body
          || (event.shiftKey ? document.activeElement === first : document.activeElement === last)) {
          event.preventDefault()
          const target = event.shiftKey ? last : first
          target.focus()
        }
      }
    }
    const outside = (event: globalThis.MouseEvent) => {
      if (isTop() && lifecycle.current.blocking && event.target === dialog.parentElement) {
        event.preventDefault()
        event.stopImmediatePropagation()
      }
    }
    const keepFocus = (event: FocusEvent) => {
      if (isTop() && event.target instanceof Node && !dialog.contains(event.target)) focusFirst()
    }
    document.addEventListener('keydown', keyboard, true)
    document.addEventListener('mousedown', outside, true)
    document.addEventListener('focusin', keepFocus)
    return () => {
      document.removeEventListener('keydown', keyboard, true)
      document.removeEventListener('mousedown', outside, true)
      document.removeEventListener('focusin', keepFocus)
      document.body.style.overflow = overflow
      if (previous?.isConnected) previous.focus()
    }
  }, [descriptionId])

  return (
    // hrl-nativo: descripción y referencia de foco del diálogo; el kit no expone ref ni aria-describedby.
    <div ref={root} id={descriptionId} tabIndex={-1} className="ex-dialog-body">{children}</div>
  )
}
