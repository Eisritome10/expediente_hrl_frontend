import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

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
  return open ? <OpenConfirmDialog onClose={onClose} onConfirm={onConfirm} title={title}
    description={description} confirmLabel={confirmLabel} cancelLabel={cancelLabel}
    cancelTone={cancelTone} loading={loading} tone={tone} /> : null
}

function OpenConfirmDialog({ onClose, onConfirm, title, description, confirmLabel,
  cancelLabel, cancelTone, loading, tone }: Omit<ConfirmDialogProps, 'open'>) {
  const [previous] = useState(() => document.activeElement instanceof HTMLElement ? document.activeElement : null)
  const content = useRef<HTMLDivElement>(null)
  const mounted = useRef(false)
  const cancel = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      queueMicrotask(() => {
        if (!mounted.current && previous?.isConnected) previous.focus()
      })
    }
  }, [previous])
  const hasDescription = description !== undefined && description !== null

  return (
    <AlertDialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <AlertDialogContent ref={content}
        {...(!hasDescription ? { 'aria-describedby': undefined } : {})}
        onCloseAutoFocus={(event) => {
        event.preventDefault()
        if (!content.current?.isConnected && previous?.isConnected) previous.focus()
      }} onOpenAutoFocus={(event) => {
        event.preventDefault()
        if (!content.current?.contains(document.activeElement)) cancel.current?.focus()
      }}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {hasDescription && <AlertDialogDescription asChild><div>{description}</div></AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button ref={cancel} type="button" variant={cancelTone === 'danger' ? 'destructive' : 'ghost'} onClick={onClose}>{cancelLabel}</Button>
          <Button type="button" variant={tone === 'danger' ? 'destructive' : 'default'} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

