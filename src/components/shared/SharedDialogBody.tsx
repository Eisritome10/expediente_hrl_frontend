import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { cx } from '@hrl/core-ui'

let dialogOpenCount = 0
let originalOverflow: string | null = null

interface SharedDialogBodyProps {
  children: ReactNode
  onClose?: () => void
  blocking?: boolean
  initialFocus?: RefObject<HTMLElement | null>
  alert?: boolean
  onEscapeKeyDown?: (event: KeyboardEvent) => void
  describedBy?: string | null
  className?: string
}

/** Puente de foco y cierre para Dialog y los popovers legacy. */
export function SharedDialogBody({ children, onClose, blocking = false, initialFocus,
  alert = false, onEscapeKeyDown, describedBy, className }: SharedDialogBodyProps) {
  const root = useRef<HTMLDivElement>(null)
  const descriptionId = useId()
  const [previous] = useState(() => document.activeElement instanceof HTMLElement ? document.activeElement : null)
  const mounted = useRef(false)
  const lifecycle = useRef({ onClose, blocking, onEscapeKeyDown })
  useLayoutEffect(() => { lifecycle.current = { onClose, blocking, onEscapeKeyDown } })
  useLayoutEffect(() => {
    const dialog = root.current?.closest('[role="dialog"],[role="alertdialog"]')
    if (!dialog) return
    if (alert) dialog.setAttribute('role', 'alertdialog')
    dialog.querySelector('.hrl-modal__cerrar')?.setAttribute('data-form-dismiss', '')
    if (describedBy === null) dialog.removeAttribute('aria-describedby')
    else dialog.setAttribute('aria-describedby', describedBy ?? descriptionId)
  }, [alert, describedBy, descriptionId])

  useEffect(() => {
    mounted.current = true
    const body = root.current
    const dialog = body?.closest<HTMLElement>('[role="dialog"],[role="alertdialog"]')
    if (!body || !dialog) return
    if (dialogOpenCount === 0) originalOverflow = document.body.style.overflow
    dialogOpenCount++
    document.body.style.overflow = 'hidden'
    const controls = () => Array.from(dialog.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])',
    )).filter((element) => element.tabIndex >= 0 && !element.closest('[hidden], [inert], [aria-hidden="true"]') && element.getClientRects().length > 0)
    const focusFirst = () => {
      const items = controls()
      const target = items.find((item) => !item.matches('.hrl-modal__cerrar')) ?? items[0] ?? dialog
      if (target === dialog) dialog.tabIndex = -1
      target.focus({ preventScroll: true })
    }
    let frame: number | undefined
    if (initialFocus?.current) initialFocus.current.focus({ preventScroll: true })
    else {
      const first = dialog.querySelector<HTMLElement>('[data-form-autofocus], [autofocus]')
      if (first) frame = requestAnimationFrame(() => { if (first.isConnected) first.focus({ preventScroll: true }) })
      else if (!dialog.contains(document.activeElement)) focusFirst()
    }
    const isTop = () => {
      const dialogs = document.querySelectorAll('[role="dialog"],[role="alertdialog"],[aria-modal="true"],dialog[open]')
      return dialogs[dialogs.length - 1] === dialog
    }
    const inPopover = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return false
      const popover = target.closest('[role="listbox"],[role="menu"]')
      if (!popover) return false
      return popover.getAttribute('role') === 'menu' || !body.contains(popover)
    }
    const keyboard = (event: KeyboardEvent) => {
      if (!isTop() || inPopover(event.target)) return
      if (event.key === 'Escape') {
        lifecycle.current.onEscapeKeyDown?.(event)
        if (event.defaultPrevented) return
        event.preventDefault()
        event.stopImmediatePropagation()
        if (!lifecycle.current.blocking) lifecycle.current.onClose?.()
      } else if (event.key === 'Tab') {
        const items = controls()
        const first = items[0]
        const last = items[items.length - 1]
        if (!first || !last) {
          event.preventDefault()
          focusFirst()
        } else if (!dialog.contains(document.activeElement) || document.activeElement === body || document.activeElement === dialog
          || (event.shiftKey ? document.activeElement === first : document.activeElement === last)) {
          event.preventDefault()
          ;(event.shiftKey ? last : first).focus()
        }
      }
    }
    // El kit escucha en window: incluso los Escape de Radix deben detenerse aquí.
    const stopKitEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') event.stopPropagation() }
    const outside = (event: MouseEvent) => {
      if (isTop() && (lifecycle.current.blocking || alert) && event.target === dialog.parentElement) {
        event.preventDefault()
        event.stopImmediatePropagation()
      }
    }
    const keepFocus = (event: FocusEvent) => {
      if (!isTop() || inPopover(event.target)) return
      if (event.target instanceof Element && event.target.closest('.hrl-toast, .ex-notify-host')) return
      if (event.target instanceof Node && !dialog.contains(event.target)) focusFirst()
    }
    document.addEventListener('keydown', keyboard, true)
    document.addEventListener('keydown', stopKitEscape)
    document.addEventListener('mousedown', outside, true)
    document.addEventListener('focusin', keepFocus)
    return () => {
      mounted.current = false
      if (frame !== undefined) cancelAnimationFrame(frame)
      document.removeEventListener('keydown', keyboard, true)
      document.removeEventListener('keydown', stopKitEscape)
      document.removeEventListener('mousedown', outside, true)
      document.removeEventListener('focusin', keepFocus)
      dialogOpenCount--
      if (dialogOpenCount === 0) document.body.style.overflow = originalOverflow ?? ''
      queueMicrotask(() => { if (!mounted.current && previous?.isConnected) previous.focus() })
    }
  }, [alert, initialFocus, previous])

  return (
    // hrl-nativo: el kit no expone ref ni aria-describedby del cuerpo del diálogo.
    <div ref={root} id={descriptionId} tabIndex={-1} className={cx('ex-dialog-body', className)}>{children}</div>
  )
}
